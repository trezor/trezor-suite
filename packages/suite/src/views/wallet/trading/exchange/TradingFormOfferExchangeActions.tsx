import { useEffect, useEffectEvent } from 'react';
import { useWatch } from 'react-hook-form';
import { useSelector } from 'react-redux';

import type { ExchangeTrade } from 'invity-api';

import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { useStartTradingFlow } from '@suite/trading';
import {
    type TradingFormAccountRootState,
    type TradingRootState,
    getApprovalFlowSteps,
    requiresTokenApproval,
    selectIsTradingNetworkFeeMissing,
    selectTradingExchangeQuoteToEstimate,
    selectTradingSendAccount,
    tradingExchangeActions,
    useTradingExchangeAllowance,
} from '@suite-common/trading';
import { isAmountTooHigh } from '@suite-common/wallet-utils';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { selectExchangeQuoteThunk } from '#src/actions/wallet/trading/exchange/selectExchangeQuoteThunk';
import { useTradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { useTradingExchangeCryptoAndProviderInfo } from '#src/hooks/wallet/trading/form/useTradingExchangeCryptoAndProviderInfo';
import { useTradingStellarActivation } from '#src/hooks/wallet/trading/useTradingStellarActivation';
import { getTradingFirstOutput } from '#src/utils/wallet/trading/tradingUtils';
import { TradingFormApproval } from '#src/views/wallet/trading/common/TradingForm/TradingFormApproval';
import { TradingFormOfferConfirmButton } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/components/TradingFormOfferConfirmButton';
import { TradingFormOfferFeeEstimateError } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/components/TradingFormOfferFeeEstimateError';
import { getTradingFormOfferAction } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/getTradingFormOfferAction';
import { useTradingFormOfferCommon } from '#src/views/wallet/trading/common/TradingForm/TradingFormOffer/hooks/useTradingFormOfferCommon';
import { useReceiveAddressModalControls } from '#src/views/wallet/trading/common/TradingSelectedOffer/TradingReceiveAddress/useReceiveAddressModalControls';

export const TradingFormOfferExchangeActions = () => {
    const { dispatch } = useServices(injectDispatch);
    const startTradingFlow = useStartTradingFlow();
    const context = useTradingFormContext<'exchange'>();
    const {
        control,
        getValues,
        shouldSendInSats,
        tradingReceiveAddress,
        isLoadingQuote,
        setIsLoadingQuote,
        confirmTrade,
        isComposing,
        hasComposeFailed,
        fetchFeesAndCompose,
        refreshQuotes,
        form: { state, helpers },
    } = context;
    const account = useSelector((reduxState: TradingFormAccountRootState) =>
        selectTradingSendAccount(reduxState, 'exchange'),
    );

    const modalControls = useReceiveAddressModalControls();
    const { chainAllowance } = useTradingExchangeAllowance({ account });
    const getCryptoInfo = useTradingExchangeCryptoAndProviderInfo();

    const [outputs, sendCryptoSelect, receiveCryptoSelect, exchangeType, rateType, provider] =
        useWatch({
            control,
            name: [
                'outputs',
                'sendCryptoSelect',
                'receiveCryptoSelect',
                'exchangeType',
                'rateType',
                'provider',
            ],
        });
    const { amount, tokenAddress } = getTradingFirstOutput(outputs);
    const areSatsUsed = !!shouldSendInSats;

    const { quote, selectedAssetCryptoId, isBaseButtonDisabled } =
        useTradingFormOfferCommon<'exchange'>();

    const isNetworkFeeMissing = useSelector((reduxState: TradingRootState) =>
        selectIsTradingNetworkFeeMissing(
            reduxState,
            selectTradingExchangeQuoteToEstimate(reduxState, {
                provider,
                exchangeType,
                sendCryptoId: sendCryptoSelect?.id,
            }),
        ),
    );

    const { stellarActivateButton, stellarActivateModal } = useTradingStellarActivation({
        account: tradingReceiveAddress.selectedAccount ?? undefined,
        receiveCryptoId: selectedAssetCryptoId ?? undefined,
    });

    const isReceiveAddressSelected = !!tradingReceiveAddress.receiveAddress;
    const shouldShowApprovalStep = quote !== undefined && requiresTokenApproval(quote);
    const isQuoteOutdated = quote?.send !== sendCryptoSelect?.id;
    const isQuoteForSelectedReceive = quote?.receive === receiveCryptoSelect?.id;
    const amountTooHigh = account
        ? isAmountTooHigh({
              amount,
              contractAddress: tokenAddress,
              account,
              areSatsUsed,
          })
        : false;

    const isLoading = shouldShowApprovalStep
        ? state.isFormLoading || isLoadingQuote || isQuoteOutdated
        : state.isFormLoading || isLoadingQuote;

    const isReadyExceptNetworkFee =
        !!account && !isBaseButtonDisabled && !amountTooHigh && !isComposing && !isLoading;
    const offerAction = getTradingFormOfferAction({
        isReadyExceptNetworkFee,
        isNetworkFeeMissing,
        hasComposeFailed,
    });
    const isButtonDisabled = offerAction !== 'confirm';

    const { receiveAddress } = tradingReceiveAddress;

    const confirmApprovalTrade = useEffectEvent(async (trade: ExchangeTrade, address: string) => {
        dispatch(tradingExchangeActions.saveSelectedQuote(undefined));
        setIsLoadingQuote(true);

        try {
            await confirmTrade({ trade, receiveAddress: address, approvalFlow: true });
        } catch {
            console.error('Failed to confirm trade on quote change');
        }

        setIsLoadingQuote(false);
    });

    useEffect(() => {
        if (shouldShowApprovalStep && quote && receiveAddress && isQuoteForSelectedReceive) {
            confirmApprovalTrade(quote, receiveAddress);
        }
    }, [quote, shouldShowApprovalStep, receiveAddress, isQuoteForSelectedReceive]);

    const selectQuote = (trade: ExchangeTrade) => {
        startTradingFlow();
        dispatch(tradingExchangeActions.saveFormValues(getValues()));
        dispatch(
            selectExchangeQuoteThunk({
                quote: trade,
                exchangeType,
                rateType,
                fractionButton: helpers.fractionButton,
            }),
        );
    };

    const startApprovalFlow = (trade: ExchangeTrade) => {
        startTradingFlow();
        dispatch(tradingExchangeActions.saveFormValues(getValues()));
        dispatch(
            tradingExchangeActions.startApprovalFlow(getApprovalFlowSteps(trade, chainAllowance)),
        );
        dispatch(gotoThunk({ routeName: 'wallet-trading-exchange-approval' }));
    };

    const onManageApproval = () => {
        startTradingFlow();
        dispatch(tradingExchangeActions.saveFormValues(getValues()));
        dispatch(
            gotoThunk({ routeName: 'wallet-trading-exchange-allowance', preserveParams: true }),
        );
    };

    const onSelectQuote = async () => {
        if (!quote || !tradingReceiveAddress.receiveAddress) return;

        const { receiveAddress } = tradingReceiveAddress;
        try {
            const newTrade = await confirmTrade({ trade: quote, receiveAddress });

            if (!newTrade) return;

            selectQuote(newTrade);
        } catch {
            // error already logged by confirmTrade thunk
        }
    };

    const onContinueClick = () => {
        modalControls.open('accountModal');
    };

    const onRetryFeeEstimate = () => {
        fetchFeesAndCompose();
    };

    const feeEstimateError =
        offerAction === 'fee-estimate-error' ? (
            <TradingFormOfferFeeEstimateError onRetry={onRetryFeeEstimate} />
        ) : null;

    const renderActionButton = () => {
        if (feeEstimateError) {
            return feeEstimateError;
        }

        if (!isReceiveAddressSelected && quote) {
            return isButtonDisabled ? null : (
                <Button
                    onClick={onContinueClick}
                    intent="brand"
                    size="large"
                    minWidth={160}
                    width="100%"
                >
                    <Translation id="TR_CONTINUE" />
                </Button>
            );
        }

        if (shouldShowApprovalStep && quote && !isLoading) {
            return (
                <TradingFormApproval
                    isComposing={isComposing}
                    isFormInvalid={state.isFormInvalid}
                    refreshQuotes={refreshQuotes}
                    onStartApprovalFlow={startApprovalFlow}
                    onManageApproval={onManageApproval}
                    onSwap={selectQuote}
                    getCryptoInfo={getCryptoInfo}
                />
            );
        }

        if (stellarActivateButton) {
            return stellarActivateButton;
        }

        if (isButtonDisabled) {
            return null;
        }

        return (
            <TradingFormOfferConfirmButton
                translationId="TR_TRADING_SWAP"
                onClick={onSelectQuote}
                testId="@trading/form/exchange-button"
            />
        );
    };

    return (
        <>
            {renderActionButton()}

            {stellarActivateModal}
        </>
    );
};
