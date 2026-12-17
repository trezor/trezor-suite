import { useMemo } from 'react';

import { BaseCurrencyValue, FormattedCryptoAmount, Sign } from '@suite/amount';
import { Translation, useTranslation } from '@suite/intl';
import { Labeling } from '@suite/labeling';
import { selectMetadataEditing } from '@suite/metadata';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type Target,
    type TransactionDisplayAmountTreatment,
    selectAccountByKey,
    selectBaseCurrency,
    selectHistoricFiatRatesByTimestamp,
    selectIsSuspiciousTransactionsBlurringEnabled,
    useDisplayBaseCurrency,
} from '@suite-common/wallet-core';
import { type AccountKey, type Timestamp } from '@suite-common/wallet-types';
import {
    convertAmountSubunitsToUnits,
    formatNetworkAmount,
    getFiatRateKey,
    getOwnOutputAmount,
    getTargetAmount,
    getTxOperation,
    isChangeOutput,
    isNftTokenTransfer,
    isOwnOutputTarget,
} from '@suite-common/wallet-utils';
import { Badge, Icon } from '@trezor/components';
import { TagFilledIcon } from '@trezor/icons';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { exhaustive } from '@trezor/type-utils';

import { AccountLabelForOwnAddress } from '#src/components/suite/labeling/AccountLabelForOwnAddress';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useOutputLabel } from '#src/hooks/wallet/useOutputLabel';

import { OwnOutputAddress } from './OwnOutputAddress';
import { TargetAddressLabel } from './TargetAddressLabel';
import { TokenTransferAddressLabel } from './TokenTransferAddressLabel';
import { AmountComponent } from '../../AmountComponent';
import { TransactionTargetLayout } from '../TransactionTargetLayout';

type TransactionTargetProps = Target & {
    transaction: WalletAccountTransaction;
    accountKey: AccountKey;
    isActionDisabled?: boolean;
    isPhishingTransaction?: boolean;
    /** How the transaction classifier wants the amounts of this transaction shown. */
    amountTreatment?: TransactionDisplayAmountTreatment;
    /** Whether an output to the sending account itself shows its own amount, unsigned. */
    areOwnOutputAmountsShown?: boolean;
};

export const TransactionTarget = ({
    type,
    payload,
    transaction,
    accountKey,
    isActionDisabled,
    isPhishingTransaction,
    amountTreatment = 'signed',
    areOwnOutputAmountsShown = false,
    targetId,
    ...baseLayoutProps
}: TransactionTargetProps) => {
    const { translationString } = useTranslation();

    const outputLabel = useOutputLabel({
        accountKey,
        txid: transaction.txid,
        deviceStaticSessionId: transaction.deviceState,
        targetId,
    });

    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const fiatRateKey = getFiatRateKey(
        transaction.symbol,
        baseCurrencyCode,
        type === 'token' ? (payload.contract as TokenAddress) : undefined,
    );

    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(transaction.symbol);

    const historicRate = useSelector(state =>
        selectHistoricFiatRatesByTimestamp(state, fiatRateKey, transaction.blockTime as Timestamp),
    );
    const accountAddresses = useSelector(state => selectAccountByKey(state, accountKey)?.addresses);
    const labelingValueBeingEdited = useSelector(selectMetadataEditing);
    const isBlurringEnabled = useSelector(state =>
        selectIsSuspiciousTransactionsBlurringEnabled(state, transaction.symbol),
    );

    const isSolanaUnstakeTx = transaction?.solanaSpecific?.stakeOperation?.type === 'unstake';

    const isOwnOutput = type === 'target' && isOwnOutputTarget(payload, transaction);
    // An own output of a plain transfer shows what it received, unsigned: it never left the
    // account. Other kinds (a Tron freeze, say) keep the amount of the transaction on the row.
    const isOwnOutputAmountShown = isOwnOutput && areOwnOutputAmountsShown;
    const isSigned = amountTreatment === 'signed' && !isOwnOutputAmountShown;
    const isAmountHidden = amountTreatment === 'hidden';
    const isChange = type === 'target' && isOwnOutput && isChangeOutput(accountAddresses, payload);

    const amount = useMemo(() => {
        // hide amount for solana unstake transactions
        if (isSolanaUnstakeTx || isAmountHidden) return null;

        switch (type) {
            case 'target':
                if (isOwnOutputAmountShown) return getOwnOutputAmount(payload, transaction);

                // The amount of a transaction sent to self is its fee, which has a row of its own.
                if (transaction.type === 'self') return null;

                return getTargetAmount(payload, transaction);
            case 'internal':
                if (transaction.type === 'self') return null;

                return payload.amount && formatNetworkAmount(payload.amount, transaction.symbol);
            case 'token':
                return convertAmountSubunitsToUnits(payload.amount, payload.decimals);
            default:
                return exhaustive(type);
        }
    }, [type, payload, transaction, isSolanaUnstakeTx, isAmountHidden, isOwnOutputAmountShown]);

    const operation = getTxOperation(type === 'target' ? transaction.type : payload.type);
    const isNft = type === 'token' && isNftTokenTransfer(payload);

    const amountComponent = useMemo(() => {
        switch (type) {
            case 'target':
            case 'internal':
                return amount ? (
                    <FormattedCryptoAmount
                        value={amount}
                        networkSymbol={transaction.symbol}
                        signValue={isSigned ? operation : undefined}
                    />
                ) : undefined;
            case 'token':
                if (!amount) return undefined;

                // AmountComponent prints a bare number without its sign, so an unsigned token
                // amount is formatted here to keep its symbol.
                return isSigned || isNft ? (
                    <AmountComponent
                        transfer={payload}
                        networkSymbol={transaction.symbol}
                        withLink={false}
                        withSign={isSigned}
                        alignNft="flex-end"
                    />
                ) : (
                    <FormattedCryptoAmount
                        value={amount}
                        networkSymbol={transaction.symbol}
                        contractAddress={payload.contract}
                    />
                );
            default:
                return exhaustive(type);
        }
    }, [amount, operation, transaction.symbol, type, payload, isSigned, isNft]);

    const fiatAmountComponent = useMemo(
        () =>
            shallDisplayBaseCurrency &&
            amount &&
            historicRate &&
            // Nothing moved in a failed transaction, so its struck-through amount has no value.
            amountTreatment !== 'struckThrough' &&
            // A token row of a transaction sent to self keeps showing no value, as before.
            (transaction.type !== 'self' || amountTreatment === 'neutral') &&
            !isPhishingTransaction &&
            !isNft ? (
                <>
                    {isSigned && operation && <Sign value={operation} grayscale />}
                    <BaseCurrencyValue
                        amount={amount}
                        symbol={transaction.symbol}
                        historicRate={historicRate}
                        useHistoricRate
                    />
                </>
            ) : undefined,
        [
            shallDisplayBaseCurrency,
            amount,
            amountTreatment,
            transaction.type,
            transaction.symbol,
            historicRate,
            isPhishingTransaction,
            operation,
            isNft,
            isSigned,
        ],
    );

    const defaultMetadataValue = `${transaction.txid}-${targetId}`;
    const isBeingEdited = defaultMetadataValue === labelingValueBeingEdited;

    const label = useMemo(() => {
        switch (type) {
            case 'target':
                return (
                    <TargetAddressLabel
                        transaction={transaction}
                        accountKey={accountKey}
                        target={payload}
                    />
                );
            case 'token':
                return <TokenTransferAddressLabel symbol={transaction.symbol} transfer={payload} />;
            case 'internal':
                return (
                    <AccountLabelForOwnAddress
                        isAddressTruncated={false}
                        address={payload.to || payload.from}
                        symbol={transaction.symbol}
                    />
                );
            default:
                return exhaustive(type);
        }
    }, [accountKey, type, transaction, payload]);

    return (
        <TransactionTargetLayout
            {...baseLayoutProps}
            useHiddenPlaceholder={!isBeingEdited}
            isBlurred={(isPhishingTransaction ?? false) && isBlurringEnabled}
            isStruckThrough={amountTreatment === 'struckThrough'}
            // Addresses are shown in full, so the label wraps where a single line would cut it off.
            isAddressLabelWrapped
            addressDetail={
                isOwnOutput && type === 'target' ? (
                    <OwnOutputAddress
                        target={payload}
                        accountKey={accountKey}
                        deviceStaticId={transaction.deviceState}
                        hasOutputLabel={!!outputLabel}
                    />
                ) : undefined
            }
            tag={
                isChange ? (
                    <Badge size="small" data-testid="@transaction-item/change-tag">
                        <Translation id="TR_TX_CHANGE_TAG" />
                    </Badge>
                ) : undefined
            }
            addressLabel={
                <Labeling
                    deviceStaticSessionId={transaction.deviceState}
                    isDisabled={isActionDisabled || isPhishingTransaction}
                    displayValue={label}
                    isDisplayValueMultiline
                    placeholder={translationString('TR_LABELING_OUTPUT_LABEL')}
                    payload={{
                        type: 'outputLabel',
                        entityKey: accountKey,
                        txid: transaction.txid,
                        outputIndex: `${targetId}`,
                        defaultValue: defaultMetadataValue,
                        networkSymbol: transaction.symbol,
                        accountDescriptor: transaction.descriptor,
                    }}
                    leftAddon={
                        outputLabel ? (
                            <Icon
                                as={TagFilledIcon}
                                size={14}
                                intent="neutral"
                                priority="secondary"
                            />
                        ) : undefined
                    }
                >
                    {outputLabel}
                </Labeling>
            }
            amount={amountComponent}
            fiatAmount={fiatAmountComponent}
        />
    );
};
