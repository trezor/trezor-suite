import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { type TradeExchangeAction, events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { leaveTradingFlowThunk } from '@suite/trading';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureEnabled,
} from '@suite-common/message-system';
import {
    getProviderTransactionDeadline,
    getSimulatedReceiveAmount,
    hasFixedPsbtFee,
    selectTradingComposedTransactionInfo,
    selectTradingExchangeActiveTrade,
    selectTradingExchangeFormStep,
    selectTradingExchangeIsLoading,
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeSelectedQuote,
    selectTradingExchangeSelectedQuoteTimestamp,
    useDexExchangeTxSimulation,
    useExchangeIssue,
    useTradingExchangeProviders,
} from '@suite-common/trading';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    selectAccountByKey,
    selectIsSendFormSigning,
} from '@suite-common/wallet-core';
import { Banner, Button, Card, Column, H2, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowsClockwiseIcon, WarningCircleIcon } from '@trezor/icons';
import { useAsyncClickHandler, useIsPastDeadline } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { TxValidityCountdownBadge } from '#src/components/suite/TxValidityCountdownBadge';
import { TRADING_DEX_SOURCE_ORIGIN } from '#src/constants/wallet/trading/txSimulation';
import { useTradingExchangeConfirmFees } from '#src/hooks/wallet/trading/useTradingExchangeConfirmFees';
import { useTradingExchangeTradeActions } from '#src/hooks/wallet/trading/useTradingExchangeTradeActions';
import { useDeviceReadyGuardWithToast } from '#src/hooks/wallet/useDeviceReadyGuardWithToast';
import { type TradingExchangeProvidersInfoProps } from '#src/types/trading/trading';
import { tradingGetAmountLabels } from '#src/utils/wallet/trading/tradingUtils';
import { TradingFormOfferFeeEstimateError } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/components/TradingFormOfferFeeEstimateError';

import { TradingOfferExchangeDetails } from './TradingOfferExchangeDetails';
import { TradingOfferExchangeIssueBanner } from './TradingOfferExchangeIssueBanner';
import { TradingOfferExchangeSimulationSubtitle } from './TradingOfferExchangeSimulationSubtitle';
import { useExchangeIssueAnalytics } from './useExchangeIssueAnalytics';
import { TradingInfoItem } from '../TradingInfo/TradingInfoItem';
import { getTradingNetworkFeeEdit } from '../TradingInfo/getTradingNetworkFeeEdit';

type TradingOfferExchangeProps = {
    stepLabel?: ReactNode;
};

export const TradingOfferExchange = ({ stepLabel }: TradingOfferExchangeProps) => {
    const { handleClick, disabled } = useAsyncClickHandler();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const formStep = useSelector(selectTradingExchangeFormStep);
    const providers = useTradingExchangeProviders();
    const receiveAccountKey = useSelector(selectTradingExchangeReceiveAccountKey);
    const receiveAccount = useSelector(
        (state: AccountsRootState) => selectAccountByKey(state, receiveAccountKey) ?? undefined,
    );

    const {
        account: sendAccount,
        refreshSelectedQuote,
        sendTransaction,
        signDataAndConfirm,
    } = useTradingExchangeTradeActions();
    const ensureDeviceReady = useDeviceReadyGuardWithToast(sendAccount?.deviceState);

    const {
        feeInfo,
        composeFormState,
        applySelectedFee,
        composableFeeLevels,
        isNetworkFeeLoading,
        hasNetworkFeeFailed,
        retryNetworkFee,
    } = useTradingExchangeConfirmFees(sendAccount);
    const { composed, selectedFee } = useSelector(selectTradingComposedTransactionInfo);

    const selectedQuote = useSelector(selectTradingExchangeSelectedQuote);
    const trade = useSelector(selectTradingExchangeActiveTrade);
    const isLoading = useSelector(selectTradingExchangeIsLoading);
    const isSigning = useSelector(selectIsSendFormSigning);
    const selectedQuoteTimestamp = useSelector(selectTradingExchangeSelectedQuoteTimestamp);

    const isTxSimulationFeatureEnabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureEnabled(state, Feature.trading.txSimulation, true),
    );

    const txSimulationParams = {
        account: sendAccount,
        isEnabled: isTxSimulationFeatureEnabled,
        sourceOrigin: TRADING_DEX_SOURCE_ORIGIN,
    };
    const {
        isLoading: isSimulationLoading,
        error: simulationError,
        data: simulationResult,
    } = useDexExchangeTxSimulation(txSimulationParams);
    const { issue, isSimulationEnabled, isSimulation } = useExchangeIssue(txSimulationParams);

    const isSelectedFeeAffordable = !composableFeeLevels;
    const visibleIssue = isSelectedFeeAffordable ? issue : null;

    useExchangeIssueAnalytics({ issue: visibleIssue, isSimulationLoading, isSimulation });

    const selectedTrade = trade?.data ?? selectedQuote;

    const providerTransactionDeadline = getProviderTransactionDeadline({
        quote: selectedQuote,
        networkType: sendAccount?.networkType,
        selectedQuoteTimestamp,
    });
    const isProviderTransactionExpired = useIsPastDeadline(providerTransactionDeadline);

    const isConfirmDisabled =
        isLoading ||
        isSigning ||
        !selectedQuote ||
        !sendAccount ||
        isSimulationLoading ||
        isNetworkFeeLoading ||
        isProviderTransactionExpired;

    if (!selectedTrade) {
        return null;
    }

    const amountLabels = tradingGetAmountLabels({ type: 'exchange', amountInCrypto: false });
    const { exchange, signData } = selectedTrade;
    const isSignData = formStep === 'SIGN_DATA' && !!signData;

    const shouldGoBackToTradeForm = !!visibleIssue || !isSelectedFeeAffordable;

    const networkFeeEdit =
        sendAccount && composableFeeLevels?.length !== 0
            ? getTradingNetworkFeeEdit({
                  account: sendAccount,
                  feeInfo,
                  composeFormState,
                  onConfirm: applySelectedFee,
                  isTokenTransfer: !!composed?.token,
                  hasFixedFee: hasFixedPsbtFee(selectedTrade, sendAccount.networkType),
              })
            : undefined;

    const simulatedReceiveAmount = getSimulatedReceiveAmount(simulationResult, selectedTrade);
    const receiveAmount = simulatedReceiveAmount ?? selectedTrade.receiveStringAmount;

    const reportConfirmAndSendStep = (action: TradeExchangeAction) => {
        analytics.report({
            type: events.tradeExchangeEvent.name,
            payload: {
                action,
                step: 'confirm-and-send',
                slippage: selectedTrade.swapSlippage,
                feeLevel: selectedFee,
            },
        });
    };

    const onConfirmAndSendClick = async () => {
        if (isSignData) {
            reportConfirmAndSendStep('continue');
            await signDataAndConfirm();

            return;
        }

        const result = await sendTransaction();

        reportConfirmAndSendStep(result ? 'continue' : 'cancel');
    };

    const onConfirmAndSendButtonClick = () =>
        handleClick(async () => {
            if (await ensureDeviceReady()) {
                await onConfirmAndSendClick();
            }
        });

    const onBackToTradeFormClick = () => {
        reportConfirmAndSendStep('cancel');
        dispatch(
            leaveTradingFlowThunk({
                fallback: { routeName: 'wallet-trading-exchange', preserveParams: true },
            }),
        );
    };

    return (
        <Card width="100%" data-testid="@trading/selected-offer">
            <Column gap={20}>
                <Column gap={4} alignItems="start">
                    {stepLabel && (
                        <Text typographyStyle="body-sm-strong" case="small-caps" intent="brand">
                            {stepLabel}
                        </Text>
                    )}
                    <Row justifyContent="space-between" alignItems="center" width="100%">
                        <H2 typographyStyle="headline-sm">
                            <Translation id="TR_TRADING_REVIEW_SWAP" />
                        </H2>
                        {providerTransactionDeadline !== undefined && (
                            <TxValidityCountdownBadge
                                deadline={providerTransactionDeadline}
                                pastDeadlineMessage="TR_TRADING_QUOTE_EXPIRED_TITLE"
                                data-testid="@trading/offer/validity-timer"
                            />
                        )}
                    </Row>
                    <TradingOfferExchangeSimulationSubtitle
                        isSimulationEnabled={isSimulationEnabled}
                        isSimulationLoading={isSimulationLoading}
                        hasSimulationError={!!simulationError}
                    />
                </Column>
                <TradingInfoItem
                    key={amountLabels.sendLabel}
                    account={sendAccount}
                    label={amountLabels.sendLabel}
                    currency={selectedTrade.send}
                    amount={selectedTrade.sendStringAmount}
                />

                <TradingInfoItem
                    key={amountLabels.receiveLabel}
                    account={receiveAccount}
                    label={amountLabels.receiveLabel}
                    currency={selectedTrade.receive}
                    amount={receiveAmount}
                    isAmountLoading={isLoading || isSimulationLoading}
                    receiveAddress={selectedTrade.receiveAddress}
                    isReceive
                />
                {sendAccount && (
                    <TradingOfferExchangeDetails
                        isLoading={isLoading}
                        isNetworkFeeLoading={isNetworkFeeLoading}
                        hasNetworkFeeFailed={hasNetworkFeeFailed}
                        account={sendAccount}
                        exchangeQuote={selectedTrade}
                        receiveAmount={receiveAmount}
                        providers={providers as TradingExchangeProvidersInfoProps}
                        exchange={exchange}
                        networkFeeEdit={networkFeeEdit}
                    />
                )}

                {hasNetworkFeeFailed && (
                    <TradingFormOfferFeeEstimateError onRetry={retryNetworkFee} />
                )}

                {!isSelectedFeeAffordable && sendAccount && (
                    <Banner
                        icon={WarningCircleIcon}
                        intent="critical"
                        title={
                            <Translation
                                id="TR_TRADING_NETWORK_FEE_MODAL_NOT_ENOUGH_FUNDS"
                                values={{
                                    networkDisplaySymbol: getNetworkDisplaySymbol(
                                        sendAccount.symbol,
                                    ),
                                }}
                            />
                        }
                        description={
                            <Translation id="TR_TRADING_NETWORK_FEE_MODAL_NOT_ENOUGH_FUNDS_DESC" />
                        }
                        data-testid="@trading/offer/not-enough-fee-banner"
                    />
                )}

                {visibleIssue && (
                    <TradingOfferExchangeIssueBanner
                        issue={visibleIssue}
                        isContinueDisabled={isConfirmDisabled || disabled}
                        isContinueLoading={isLoading || isSigning || disabled}
                        onContinueAnywayClick={onConfirmAndSendButtonClick}
                    />
                )}

                {isProviderTransactionExpired && (
                    <Button
                        data-testid="@trading/offer/refresh-transaction"
                        iconLeft={ArrowsClockwiseIcon}
                        intent="warning"
                        priority="secondary"
                        isLoading={disabled}
                        isDisabled={isLoading || disabled}
                        onClick={() => handleClick(refreshSelectedQuote)}
                        size="large"
                        width="100%"
                    >
                        <Translation id="TR_TRADING_REFRESH_TRANSACTION" />
                    </Button>
                )}

                {!isProviderTransactionExpired && shouldGoBackToTradeForm && (
                    <Button
                        data-testid="@trading/offer/back-to-trade-form"
                        intent="neutral"
                        isDisabled={isLoading || disabled}
                        onClick={onBackToTradeFormClick}
                        size="large"
                        width="100%"
                    >
                        <Translation id="TR_TRADING_BACK_TO_TRADE_FORM" />
                    </Button>
                )}

                {!isProviderTransactionExpired && !shouldGoBackToTradeForm && (
                    <Button
                        data-testid="@trading/offer/confirm-on-trezor-and-send"
                        isLoading={isLoading || isSigning || disabled}
                        isDisabled={isConfirmDisabled || disabled}
                        onClick={onConfirmAndSendButtonClick}
                        size="large"
                        width="100%"
                    >
                        <Translation id="TR_EXCHANGE_CONFIRM_ON_TREZOR_SEND" />
                    </Button>
                )}
            </Column>
        </Card>
    );
};
