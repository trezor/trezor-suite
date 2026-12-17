import { AccountLabel, selectSelectedAccountKey } from '@suite/account';
import { DebugOnlyBadge, selectIsDebugModeActive } from '@suite/debug';
import { FeeRate } from '@suite/fees';
import { Translation } from '@suite/intl';
import { selectConnectPopupCall } from '@suite-common/connect-popup';
import { formatDurationStrict } from '@suite-common/suite-utils';
import { getIsTxValidityTimerShown } from '@suite-common/transaction-review';
import { type NetworkType, getNetwork } from '@suite-common/wallet-config';
import {
    type WalletCoreCompoundRootState,
    selectIsTxOutputInternal,
    selectRawNetworkFeeInfo,
    selectSendFormDrafts,
} from '@suite-common/wallet-core';
import { type FeeInfo, type SendFormDraftKey } from '@suite-common/wallet-types';
import { asAmountUnit, getFee, getStakeType, unitsToSubunits } from '@suite-common/wallet-utils';
import { Box, IconButton, Note, Row, Text } from '@trezor/components';
import { BroadcastIcon, ClockIcon, ComputerTowerIcon, InfoIcon, ReceiptIcon } from '@trezor/icons';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { TokenIcon } from '@trezor/product-components';
import { BigNumber } from '@trezor/utils';

import { ConnectCallSource } from '#src/components/suite/ConnectCallSource';
import { useConnectedDateFnsLocale } from '#src/hooks/suite/useConnectedDateFnsLocale';
import { useSelector } from '#src/hooks/suite/useSelector';

import { useTransactionReviewContext } from './TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewEthereumNotes } from './TransactionReviewEthereumNotes';
import { TransactionReviewOutputTimer } from './TransactionReviewOutputList/TransactionReviewOutputTimer';
import { TransactionReviewTronFeeNotes } from './TransactionReviewTronFeeNotes';

const getEstimatedTime = (
    networkType: NetworkType,
    feeInfo: FeeInfo | undefined,
    tx: GeneralPrecomposedTransactionFinal,
): number | undefined => {
    if (!feeInfo) return;

    const matchedFeeLevel = feeInfo.levels.find(item => item.feePerUnit === tx.feePerByte);

    // TODO: estimated EVM time, blocks logic in connect
    if (networkType !== 'bitcoin' || !matchedFeeLevel) return;

    return matchedFeeLevel.blocks * feeInfo.blockTime * 60;
};

type TransactionReviewSummaryProps = {
    onDetailsClick: () => void;
};

/** The header of the review: the signing account, the fee and how long the transaction is valid. */
export const TransactionReviewSummary = ({ onDetailsClick }: TransactionReviewSummaryProps) => {
    const {
        account,
        precomposedTx: tx,
        precomposedForm,
        serializedTx,
        outputs,
        isFirstStep,
        deadline,
        shouldCheckTxTimeValidity,
        isSending,
        onTryAgain,
    } = useTransactionReviewContext();
    const stakeType = getStakeType(precomposedForm);
    const isInternalTransfer = useSelector((state: WalletCoreCompoundRootState) =>
        selectIsTxOutputInternal(state, account.symbol, outputs[0]),
    );
    const isTimerShown = getIsTxValidityTimerShown({
        deadline,
        shouldCheckTxTimeValidity,
        isFirstStep,
        hasSignedTx: !!serializedTx,
        isInternalTransfer,
        isTrading: !!precomposedForm.trading?.activeSection,
        stakeType,
    });
    const drafts = useSelector(selectSendFormDrafts);
    const currentAccountKey = useSelector(selectSelectedAccountKey) as string;
    const rawFeeInfo = useSelector(state => selectRawNetworkFeeInfo(state, account.symbol));
    const locale = useConnectedDateFnsLocale();
    const { symbol, networkType } = account;
    const network = getNetwork(symbol);
    const fee = getFee(account.networkType, tx);
    const estimateTime = getEstimatedTime(networkType, rawFeeInfo, tx);
    const connectPopupCall = useSelector(selectConnectPopupCall);
    const isDebug = useSelector(selectIsDebugModeActive);

    const formFeeRate = drafts[currentAccountKey as SendFormDraftKey]?.feePerUnit; // Todo: is this cast correct? https://github.com/trezor/trezor-suite/issues/24918
    const isFeeCustom = drafts[currentAccountKey as SendFormDraftKey]?.selectedFee === 'custom'; // Todo: is this cast correct? https://github.com/trezor/trezor-suite/issues/24918
    const isComposedFeeRateDifferent = isFeeCustom && formFeeRate !== fee;
    const isBroadcast = precomposedForm.options.includes('broadcast');

    return (
        <>
            <Row justifyContent="space-between" gap={8}>
                <Row columnGap={16} rowGap={4} flexWrap="wrap" flex="1" minWidth={0}>
                    <Row gap={4} minWidth={0} maxWidth="100%">
                        <TokenIcon size={16} networkSymbol={symbol} />
                        <AccountLabel
                            account={account}
                            showAccountTypeBadge
                            accountTypeBadgeSize="small"
                            data-testid="@modal/header/account-label"
                        />
                    </Row>

                    {estimateTime !== undefined && (
                        <Note data-testid="@modal/header/estimated-time" icon={ClockIcon}>
                            {'≈ '}
                            <Text data-testid="@modal/header/estimated-time/value">
                                {formatDurationStrict(estimateTime, locale)}
                            </Text>
                        </Note>
                    )}

                    {networkType === 'ethereum' && <TransactionReviewEthereumNotes />}

                    {!['ethereum', 'solana', 'tron'].includes(networkType) && (
                        <Note data-testid="@modal/header/fee-rate" icon={ReceiptIcon}>
                            <FeeRate feeRate={fee} networkType={network.networkType} />
                        </Note>
                    )}

                    {networkType === 'tron' && <TransactionReviewTronFeeNotes />}

                    {isComposedFeeRateDifferent && network.networkType === 'bitcoin' && (
                        <Text data-testid="@modal/header/fee-rate-changed">
                            <Translation id="TR_FEE_RATE_CHANGED" />
                        </Text>
                    )}

                    {!stakeType && !isBroadcast && connectPopupCall?.state !== 'ongoing' && (
                        <Note data-testid="@modal/header/broadcast" icon={BroadcastIcon}>
                            <Translation id="BROADCAST" />
                            {': '}
                            <Text data-testid="@modal/header/broadcast/state" intent="critical">
                                <Translation id="TR_OFF" />
                            </Text>
                        </Note>
                    )}

                    {connectPopupCall?.state === 'ongoing' && (
                        <ConnectCallSource data-testid="@modal/header/connect-source" />
                    )}

                    {tx.inputs.length > 0 && (
                        // TODO: IconButton doesn't take margin even though it should
                        <Box margin={{ left: 'auto' }}>
                            <IconButton
                                onClick={() => onDetailsClick()}
                                data-testid="@modal/header/details-button"
                                intent="neutral"
                                priority="secondary"
                                icon={InfoIcon}
                                tooltip={{
                                    content: <Translation id="TR_TRANSACTION_DETAILS" />,
                                }}
                            />
                        </Box>
                    )}
                </Row>
                {isTimerShown && (
                    <Row gap={8} flex="none">
                        <TransactionReviewOutputTimer
                            deadline={deadline}
                            onTryAgain={onTryAgain}
                            isMinimal
                            isSending={isSending}
                        />
                    </Row>
                )}
            </Row>
            {networkType === 'solana' && isDebug && (
                <Row margin={{ top: 8 }} gap={8}>
                    <DebugOnlyBadge />
                    <Note data-testid="@modal/header/cu-limit" icon={ComputerTowerIcon}>
                        CU Limit
                        {': '}
                        <Text data-testid="@modal/header/cu-limit/value">{tx.feeLimit}</Text> CU
                    </Note>
                    <Note data-testid="@modal/header/cu-price" icon={ComputerTowerIcon}>
                        CU Price
                        {': '}
                        <FeeRate
                            feeRate={unitsToSubunits({
                                value: asAmountUnit(new BigNumber(tx.feePerByte)),
                                decimals: -6,
                            })}
                            networkType={network.networkType}
                        />
                        /CU
                    </Note>
                </Row>
            )}
        </>
    );
};
