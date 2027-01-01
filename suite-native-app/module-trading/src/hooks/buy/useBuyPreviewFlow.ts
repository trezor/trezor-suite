import { useSelector } from 'react-redux';

import type { BuyTradeResponse } from 'invity-api';

import {
    buyThunks,
    selectTradingBuyIsLoading,
    selectTradingBuyReceiveAccountKey,
    selectTradingBuyReceiveAddress,
    selectTradingBuySelectedQuote,
    tradingBuyActions,
    useTradingCoinInfo,
} from '@suite-common/trading';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { getAnalyticsTradingBuyPayload } from '@suite-native/trading-analytics';
import { buildTradingUrl, useBrowserAuth } from '@suite-native/trading-browser-auth';
import { tradingActions } from '@suite-native/trading-state';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useCloseTradingFlow } from '../general/useCloseTradingFlow';
import { useOpenTradeDetail } from '../general/useOpenTradeDetail';

export const useBuyPreviewFlow = () => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const closeTradingFlow = useCloseTradingFlow();
    const openTradeDetail = useOpenTradeDetail();

    const selectedQuote = useSelector(selectTradingBuySelectedQuote);
    const receiveAccountKey = useSelector(selectTradingBuyReceiveAccountKey);
    const receiveAddress = useSelector(selectTradingBuyReceiveAddress);
    const isLoading = useSelector(selectTradingBuyIsLoading);
    const receiveAccount = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, receiveAccountKey),
    );
    const coinInfo = useTradingCoinInfo(selectedQuote?.receiveCurrency);
    const quoteAnalyticsData = getAnalyticsTradingBuyPayload({
        quote: selectedQuote,
        coinInfo,
    });

    const { openBrowserForFormData } = useBrowserAuth('buy');

    const canProceed = !isLoading && !!selectedQuote && !!receiveAccount && !!receiveAddress;

    const reportTradeConfirmation = () => {
        analytics.report({
            type: events.tradingConfirmTradeEvent.name,
            payload: {
                type: 'buy',
            },
        });
    };

    const handleTradeResponse = async (response: BuyTradeResponse, returnUrl: string) => {
        if (response.trade.paymentId) {
            dispatch(tradingBuyActions.saveTransactionId(response.trade.paymentId));
        }

        if (response.tradeForm) {
            await openBrowserForFormData(response.tradeForm.form, returnUrl);
        }

        dispatch(tradingActions.requestTradingFormReset('buy'));

        if (response.trade.orderId) {
            openTradeDetail({ orderId: response.trade.orderId, tradingType: 'buy' });
        } else {
            closeTradingFlow();
        }

        dispatch(tradingBuyActions.clearQuotesAndParams());
    };

    const confirmTrade = async () => {
        if (!canProceed || !selectedQuote || !receiveAccount || !receiveAddress) {
            return;
        }

        analytics.report({
            type: events.tradingBuyEvent.name,
            payload: {
                step: 'buy-preview',
                action: 'continue',
                ...quoteAnalyticsData,
            },
        });

        const returnUrl = buildTradingUrl({
            actionType: 'trade',
            tradeType: 'buy',
            orderId: selectedQuote.orderId,
        });

        await dispatch(
            buyThunks.confirmTradeThunk({
                address: receiveAddress,
                returnUrl,
                account: receiveAccount,
                processResponseData: response => handleTradeResponse(response, returnUrl),
                triggerAnalyticsTradeConfirmation: reportTradeConfirmation,
            }),
        );
    };

    return {
        canProceed,
        isLoading,
        confirmTrade,
    };
};
