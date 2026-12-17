import { type MouseEventHandler, type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Address, selectAddressLabel } from '@suite/address';
import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { Translation, useTranslation } from '@suite/intl';
import { Labeling } from '@suite/labeling';
import {
    selectIsLegacyLabelingVisible,
    selectLabelingDataForSelectedAccount,
} from '@suite/metadata';
import { openModal } from '@suite/modal';
import { selectIsSuiteSyncEnabled, selectSuiteSyncOutputLabels } from '@suite-common/suite-sync';
import { type SuiteSyncOutput } from '@suite-common/suite-sync-storage';
import { useDisplayBaseCurrency } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { formatNetworkAmount, getUtxoOutpoint } from '@suite-common/wallet-utils';
import {
    Checkbox,
    Column,
    GhostContainer,
    Icon,
    InfoSegments,
    Row,
    Spinner,
    Text,
    TextButton,
    Tooltip,
} from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ChangeIcon, ClockIcon, TagFilledIcon, TagIcon, XCircleIcon } from '@trezor/icons';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import {
    type CoinControlPickerProps,
    type CoinControlSelection,
    type CoinControlUtxo,
} from '@trezor/network-module-suite-types';
import { injectDispatch, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { useCoinjoinUnavailableUtxos } from './useCoinjoinUnavailableUtxos';

type ResolveUtxoSpendableProps = {
    utxo: CoinControlUtxo;
    coinjoinRegisteredUtxos: CoinControlUtxo[];
};

// Same as MINIMAL_COINBASE_CONFIRMATIONS in '@trezor/utxo-lib'; It is redeclared here to avoid
// some magic import/export errors. This is very niche stuff and probably never changes.
// Also, this most probably bothers only developers on Regtest.
const MINIMAL_COINBASE_CONFIRMATIONS = 100;

const resolveUtxoSpendable = ({
    utxo,
    coinjoinRegisteredUtxos,
}: ResolveUtxoSpendableProps): ReactNode | null => {
    if (utxo.coinbase === true && utxo.confirmations < MINIMAL_COINBASE_CONFIRMATIONS) {
        return (
            <Translation
                id="TR_UTXO_NOT_MATURED_COINBASE"
                values={{ confirmations: MINIMAL_COINBASE_CONFIRMATIONS }}
            />
        );
    }

    if (coinjoinRegisteredUtxos.includes(utxo)) {
        return <Translation id="TR_UTXO_REGISTERED_IN_COINJOIN" />;
    }

    return null;
};

type UtxoSelectionProps = Pick<
    CoinControlPickerProps,
    'renderTransactionTimestamp' | 'renderUtxoAnonymity'
> & {
    account: Account;
    selection: CoinControlSelection;
    transaction?: WalletAccountTransaction;
    utxo: CoinControlUtxo;
};

export const UtxoSelection = ({
    account,
    selection,
    renderTransactionTimestamp,
    renderUtxoAnonymity,
    transaction,
    utxo,
}: UtxoSelectionProps) => {
    const {
        selectedUtxoOutpoints,
        coinjoinRegisteredUtxos,
        composedInputs,
        toggleUtxoSelection,
        isCoinControlEnabled,
    } = selection;

    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);
    const isLegacyLabelingVisible = useSelector(selectIsLegacyLabelingVisible);

    // selecting metadata from store rather than send form context which does not update on metadata change
    const { outputLabels } = useSelector(selectLabelingDataForSelectedAccount);
    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(account.symbol);
    const suiteSyncOutputLabels = useSelector(
        (state: Parameters<typeof selectSuiteSyncOutputLabels>[0]) =>
            isSuiteSyncEnabled
                ? selectSuiteSyncOutputLabels(state, account.deviceState)
                : returnStableArrayIfEmpty<SuiteSyncOutput>(),
    );
    const { translationString } = useTranslation();

    const { dispatch } = useServices(injectDispatch);
    const addressLabel = useSelector((state: Parameters<typeof selectAddressLabel>[0]) =>
        selectAddressLabel(state, {
            address: utxo.address,
            deviceStaticId: account.deviceState,
        }),
    );

    const coinjoinUnavailableMessage = useCoinjoinUnavailableUtxos({ account, utxo });
    const isPendingTransaction = utxo.confirmations === 0;
    const isChangeAddress = utxo.path.split('/').at(-2) === '1'; // change address always has a 1 on the penultimate level of the derivation path
    const anonymity = account.addresses?.anonymitySet?.[utxo.address];

    const isChecked = isCoinControlEnabled
        ? selectedUtxoOutpoints.has(getUtxoOutpoint(utxo))
        : composedInputs.some(u => u.prev_hash === utxo.txid && u.prev_index === utxo.vout);

    const unspendableTooltip = resolveUtxoSpendable({ utxo, coinjoinRegisteredUtxos });
    const isDisabled = unspendableTooltip !== null;

    const handleCheckbox = () => toggleUtxoSelection(utxo);
    const showTransactionDetail: MouseEventHandler = e => {
        e.stopPropagation();

        if (transaction) {
            dispatch(
                openModal({
                    type: 'transaction-detail',
                    txid: transaction.txid,
                    descriptor: transaction.descriptor,
                    symbol: transaction.symbol,
                    deviceState: transaction.deviceState,
                    flow: 'detail',
                }),
            );
        }
    };

    const outputLabel =
        suiteSyncOutputLabels.find(it => it.txId === utxo.txid && it.txTargetId === `${utxo.vout}`)
            ?.label ??
        (isLegacyLabelingVisible ? outputLabels?.[utxo.txid]?.[utxo.vout] : undefined);

    return (
        <GhostContainer
            isDisabled={isDisabled}
            onClick={handleCheckbox}
            padding={12}
            margin={{ horizontal: -12 }}
            as="div"
            data-testid="@coin-control/utxo"
        >
            <Row gap={24} width="100%">
                <Tooltip content={unspendableTooltip}>
                    <Checkbox
                        isChecked={isChecked}
                        isDisabled={isDisabled}
                        onChange={handleCheckbox}
                        onClick={e => e.stopPropagation()}
                    />
                </Tooltip>
                <Column flex="1" gap={0} minWidth={0}>
                    {/* When the address and amount don't fit on one line (narrow window, long label),
                    the amount wraps below instead of being clipped by the Card. */}
                    <Row columnGap={12} flexWrap="wrap" justifyContent="space-between">
                        <Text typographyStyle="body-md" as="div">
                            <Row>
                                <Labeling
                                    deviceStaticSessionId={account.deviceState}
                                    payload={{
                                        type: 'addressLabel',
                                        entityKey: account.key,
                                        defaultValue: utxo.address,
                                        accountDescriptor: account.descriptor,
                                        networkSymbol: account.symbol,
                                    }}
                                    displayValue={<Address value={utxo.address} isTruncated />}
                                    placeholder={translationString('TR_LABELING_ADDRESS_LABEL')}
                                    maxWidth={350}
                                    minHeight={28}
                                    gap={6}
                                    leftAddon={
                                        <>
                                            {isPendingTransaction && (
                                                <Tooltip
                                                    content={
                                                        <Translation id="TR_IN_PENDING_TRANSACTION" />
                                                    }
                                                >
                                                    <Icon
                                                        as={ClockIcon}
                                                        intent="neutral"
                                                        priority="secondary"
                                                        size={16}
                                                    />
                                                </Tooltip>
                                            )}
                                            {coinjoinUnavailableMessage && (
                                                <Tooltip content={coinjoinUnavailableMessage}>
                                                    <Icon
                                                        as={XCircleIcon}
                                                        intent="neutral"
                                                        priority="secondary"
                                                        size={16}
                                                    />
                                                </Tooltip>
                                            )}
                                            {isChangeAddress && (
                                                <Tooltip
                                                    content={
                                                        <Translation id="TR_CHANGE_ADDRESS_TOOLTIP" />
                                                    }
                                                >
                                                    <Icon
                                                        as={ChangeIcon}
                                                        intent="neutral"
                                                        priority="secondary"
                                                        size={16}
                                                    />
                                                </Tooltip>
                                            )}
                                        </>
                                    }
                                >
                                    {addressLabel}
                                </Labeling>
                            </Row>
                        </Text>
                        <Text textWrap="nowrap" margin={{ left: 'auto' }}>
                            <FormattedCryptoAmount
                                value={formatNetworkAmount(utxo.amount, account.symbol)}
                                networkSymbol={account.symbol}
                            />
                        </Text>
                    </Row>
                    <Row justifyContent="space-between" gap={12}>
                        <InfoSegments
                            typographyStyle="body-sm"
                            intent="neutral"
                            priority="secondary"
                            gap={6}
                        >
                            {transaction ? (
                                renderTransactionTimestamp(transaction)
                            ) : (
                                <Tooltip
                                    cursor="pointer"
                                    content={<Translation id="TR_LOADING_TRANSACTION_DETAILS" />}
                                >
                                    <Spinner size={16} isDisabled={true} />
                                </Tooltip>
                            )}
                            {anonymity && renderUtxoAnonymity(anonymity)}
                            {transaction && (
                                <TextButton
                                    size="small"
                                    intent="neutral"
                                    onClick={showTransactionDetail}
                                    isUnderlined
                                >
                                    <Translation id="TR_DETAIL" />
                                </TextButton>
                            )}
                            <Labeling
                                deviceStaticSessionId={account.deviceState}
                                displayValue={<Translation id="TR_LABELING_ADD_LABEL" />}
                                payload={{
                                    type: 'outputLabel',
                                    entityKey: account.key,
                                    txid: utxo.txid,
                                    outputIndex: `${utxo.vout}`,
                                    defaultValue: `${utxo.txid}-${utxo.vout}`,
                                    networkSymbol: account.symbol,
                                    accountDescriptor: account.descriptor,
                                }}
                                gap={6}
                                leftAddon={
                                    <Icon
                                        as={outputLabel ? TagFilledIcon : TagIcon}
                                        intent="neutral"
                                        priority="secondary"
                                        size={12}
                                    />
                                }
                                placeholder={translationString('TR_LABELING_OUTPUT_LABEL')}
                                maxWidth={250}
                            >
                                {outputLabel}
                            </Labeling>
                        </InfoSegments>
                        {shallDisplayBaseCurrency && (
                            <Text
                                typographyStyle="body-sm"
                                intent="neutral"
                                priority="secondary"
                                as="div"
                            >
                                <BaseCurrencyValue
                                    amount={formatNetworkAmount(utxo.amount, account.symbol, false)}
                                    symbol={account.symbol}
                                />
                            </Text>
                        )}
                    </Row>
                </Column>
            </Row>
        </GhostContainer>
    );
};
