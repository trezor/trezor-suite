import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import type { SellFiatTrade, SellFiatTradeResponse } from 'invity-api';

import {
    selectTradingSellSelectedQuote,
    sellThunks,
    useTradingSellProviders,
} from '@suite-common/trading';
import { buildTradingUrl, useBrowserAuth } from '@suite-native/trading-browser-auth';
import { selectSellSelectedSendAccount } from '@suite-native/trading-state';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useTradingTransaction } from '../general/useTradingTransaction';

export const useSellFlow = () => {
    const { dispatch } = useServices(injectDispatch);
    const sellProviders = useTradingSellProviders();

    const selectedQuote = useSelector(selectTradingSellSelectedQuote);

    const sendAccount = useSelector(selectSellSelectedSendAccount);

    const { openBrowserForFormData } = useBrowserAuth('sell');

    const getCommonFunctions = useCallback(
        (trade?: SellFiatTrade) => {
            const tradeToUse = trade ?? selectedQuote;

            if (!tradeToUse) {
                console.warn('No trade to use for get common functions');

                return;
            }

            const returnUrl = buildTradingUrl({
                actionType: 'trade',
                tradeType: 'sell',
                orderId: tradeToUse.orderId,
            });

            const triggerAnalyticsTradeConfirmation = () => {
                // TODO: add analytics
            };

            const processResponseData = (response: SellFiatTradeResponse) =>
                openBrowserForFormData(response.tradeForm?.form, returnUrl);

            return {
                returnUrl,
                triggerAnalyticsTradeConfirmation,
                processResponseData,
            };
        },
        [openBrowserForFormData, selectedQuote],
    );

    const {
        txnErrorString,
        composeTradingTransaction,
        signAndSendTransaction,
        serializedTx,
        resolveTransactionSendConsent,
        isTransactionSendConsentRequested,
    } = useTradingTransaction({
        tradeType: 'sell',
        returnUrl: getCommonFunctions(selectedQuote)?.returnUrl,
        processResponseData: getCommonFunctions(selectedQuote)?.processResponseData,
        triggerAnalyticsTradeConfirmation:
            getCommonFunctions(selectedQuote)?.triggerAnalyticsTradeConfirmation,
    });

    const doSellTrade = useCallback(
        async (trade: SellFiatTrade) => {
            const commonFunctions = getCommonFunctions(trade);
            if (!commonFunctions || !sendAccount) {
                console.warn('No common functions or send account for do sell trade');

                return;
            }

            const { processResponseData, returnUrl } = commonFunctions;

            await dispatch(
                sellThunks.handleTradeThunk({
                    account: sendAccount,
                    trade,
                    returnUrl,
                    processResponseData,
                }),
            );
        },
        [dispatch, getCommonFunctions, sendAccount],
    );

    const requestTradeWhenRequired = useCallback(async () => {
        if (!selectedQuote) {
            console.warn('No selected quote for trade request');

            return;
        }

        // empty quoteId means the partner requests login first, requestTrade to get login screen
        const provider = selectedQuote.exchange
            ? sellProviders?.[selectedQuote.exchange]
            : undefined;

        if (provider?.flow === 'BANK_ACCOUNT' || !selectedQuote.quoteId) {
            await doSellTrade(selectedQuote);
        }
    }, [selectedQuote, sellProviders, doSellTrade]);

    return {
        txnErrorString,
        composeTradingTransaction,
        signAndSendTransaction,
        serializedTx,
        resolveTransactionSendConsent,
        isTransactionSendConsentRequested,
        doSellTrade,
        requestTradeWhenRequired,
    };
};
