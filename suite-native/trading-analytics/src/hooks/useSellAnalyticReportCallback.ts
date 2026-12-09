import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import type { SellFiatTrade } from 'invity-api';

import { selectTradingSellSelectedQuote, useTradingCoinInfo } from '@suite-common/trading';
import {
    type TradingSellAction,
    type TradingSellStep,
    events,
    injectNativeAnalytics,
} from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';

import { getAnalyticsTradingSellPayload } from '../utils/quotesUtils';

export type TradingSellAnalyticReportCallback = (
    step: TradingSellStep,
    action: TradingSellAction,
) => void;

export const useSellAnalyticReportCallback = (
    candidateQuote?: SellFiatTrade,
): TradingSellAnalyticReportCallback => {
    const { analytics } = useServices(injectNativeAnalytics);
    const persistedQuote = useSelector(selectTradingSellSelectedQuote);
    const quote = candidateQuote || persistedQuote;

    const coinInfo = useTradingCoinInfo(quote?.cryptoCurrency);

    const quoteAnalyticsData = getAnalyticsTradingSellPayload({
        quote,
        coinInfo,
    });

    return useCallback(
        (step: TradingSellStep, action: TradingSellAction) => {
            analytics.report({
                type: events.tradingSellEvent.name,
                payload: {
                    step,
                    action,
                    ...(quoteAnalyticsData || {}),
                },
            });
        },
        [analytics, quoteAnalyticsData],
    );
};
