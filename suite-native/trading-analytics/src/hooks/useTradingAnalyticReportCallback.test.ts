import { mockTradingQueryClient } from '@suite-common/trading/mocks';
import {
    type NativeAnalyticsDep,
    type TradingExchangeAction,
    type TradingExchangeStep,
    type TradingSellAction,
    type TradingSellStep,
    events,
} from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import {
    banxaCreditCardSellQuote,
    getExchangeCatalog,
    getInfoCatalog,
    getWalletState,
    mercuryoFixedWorstQuote,
} from '@suite-native/trading-fixtures';

import { useTradingAnalyticReportCallback } from './useTradingAnalyticReportCallback';

const reportMock = jest.fn();
const services: NativeAnalyticsDep & {
    queryClient: ReturnType<typeof mockTradingQueryClient>;
} = {
    analytics: mockNativeAnalytics(reportMock),
    queryClient: mockTradingQueryClient({
        infoCatalog: getInfoCatalog(),
        exchangeCatalog: getExchangeCatalog(),
    }),
};

describe('useTradingAnalyticReportCallback', () => {
    let preloadedState: Record<string, unknown>;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('when tradingType is "sell"', () => {
        beforeEach(() => {
            preloadedState = {
                wallet: {
                    ...getWalletState({ tradeType: 'sell' }),
                    trading: {
                        ...getWalletState({ tradeType: 'sell' }).trading,
                        sell: {
                            ...getWalletState({ tradeType: 'sell' }).trading.sell,
                            selectedQuote: banxaCreditCardSellQuote,
                        },
                    },
                },
            };
        });

        it('should return sell analytics callback', async () => {
            const { result } = await renderHookWithStoreProvider(
                () => useTradingAnalyticReportCallback('sell'),
                { preloadedState, services },
            );

            (result.current as (step: TradingSellStep, action: TradingSellAction) => void)(
                'sell-form',
                'visit',
            );

            expect(reportMock).toHaveBeenCalledWith({
                type: events.tradingSellEvent.name,
                payload: expect.objectContaining({
                    step: 'sell-form',
                    action: 'visit',
                }),
            });
        });
    });

    describe('when tradingType is "exchange"', () => {
        beforeEach(() => {
            preloadedState = {
                wallet: {
                    ...getWalletState({ tradeType: 'exchange' }),
                    trading: {
                        ...getWalletState({ tradeType: 'exchange' }).trading,
                        exchange: {
                            ...getWalletState({ tradeType: 'exchange' }).trading.exchange,
                            selectedQuote: mercuryoFixedWorstQuote,
                        },
                    },
                },
            };
        });

        it('should return exchange analytics callback', async () => {
            const { result } = await renderHookWithStoreProvider(
                () => useTradingAnalyticReportCallback('exchange'),
                { preloadedState, services },
            );

            (result.current as (step: TradingExchangeStep, action: TradingExchangeAction) => void)(
                'exchange-form',
                'continue',
            );

            expect(reportMock).toHaveBeenCalledWith({
                type: events.tradingExchangeEvent.name,
                payload: expect.objectContaining({
                    step: 'exchange-form',
                    action: 'continue',
                    exchangeName: 'mercuryo',
                }),
            });
        });
    });

    describe('when tradingType is undefined', () => {
        beforeEach(() => {
            preloadedState = {
                wallet: getWalletState({ tradeType: 'exchange' }),
            };
        });

        it('should return null action (no analytics)', async () => {
            const { result } = await renderHookWithStoreProvider(
                () => useTradingAnalyticReportCallback(undefined),
                { preloadedState, services },
            );

            result.current('fee-selection', 'visit');

            expect(reportMock).not.toHaveBeenCalled();
        });
    });

    describe('when tradingType is "buy"', () => {
        beforeEach(() => {
            preloadedState = {
                wallet: getWalletState({ tradeType: 'buy' }),
            };
        });

        it('should return null action (no analytics)', async () => {
            const { result } = await renderHookWithStoreProvider(
                () => useTradingAnalyticReportCallback('buy'),
                { preloadedState, services },
            );

            result.current('fee-selection', 'visit');

            expect(reportMock).not.toHaveBeenCalled();
        });
    });
});
