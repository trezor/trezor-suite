import { type Store } from '@reduxjs/toolkit';

import { type AccountsRootState } from '@suite-common/wallet-core';
import { type NativeAnalyticsDep, events } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import {
    btc1NormalAccount,
    getInitializedTradingState,
    mercuryoApplePayBuyQuote,
} from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';

import { useBuyPreviewFlow } from './useBuyPreviewFlow';
import {
    createTradingTestQueryClient,
    createTradingTestStore,
} from '../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState;

const mockCloseTradingFlow = jest.fn();

jest.mock('../general/useCloseTradingFlow', () => ({
    useCloseTradingFlow: () => mockCloseTradingFlow,
}));

const mockOpenTradeDetail = jest.fn();

jest.mock('../general/useOpenTradeDetail', () => ({
    useOpenTradeDetail: () => mockOpenTradeDetail,
}));

const mockOpenBrowserForFormData = jest.fn();

jest.mock('@suite-native/trading-browser-auth', () => ({
    ...jest.requireActual('@suite-native/trading-browser-auth'),
    useBrowserAuth: () => ({ openBrowserForFormData: mockOpenBrowserForFormData }),
}));

const mockConfirmTradeThunk = jest.fn();

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    buyThunks: {
        confirmTradeThunk: (payload: unknown) => {
            mockConfirmTradeThunk(payload);

            // Return a thunk so redux-thunk intercepts it before the serializable check middleware
            return () => Promise.resolve();
        },
    },
}));

const mockReport = jest.fn();
const services: NativeAnalyticsDep = {
    analytics: mockNativeAnalytics(mockReport),
};

describe('useBuyPreviewFlow', () => {
    const receiveAddress =
        btc1NormalAccount.addresses?.used?.[0]?.address ?? btc1NormalAccount.descriptor;

    beforeEach(() => {
        jest.clearAllMocks();
        mockOpenBrowserForFormData.mockResolvedValue(undefined);
    });

    const getInitializedStore = ({
        isLoading = false,
        withFullState = false,
    }: {
        isLoading?: boolean;
        withFullState?: boolean;
    } = {}) => {
        const baseBuyState = getInitializedTradingState().buy;

        return createTradingTestStore({
            tradeType: 'buy',
            overrides: {
                wallet: {
                    trading: {
                        ...getInitializedTradingState(),
                        buy: {
                            ...baseBuyState,
                            isLoading,
                            ...(withFullState && {
                                selectedQuote: mercuryoApplePayBuyQuote,
                                receiveAddress,
                                receiveAccountKey: btc1NormalAccount.key,
                            }),
                        },
                    },
                },
            },
        });
    };

    const renderHook = (store: Store<State>) =>
        renderHookWithStoreProvider(() => useBuyPreviewFlow(), {
            services: { ...services, store, queryClient: createTradingTestQueryClient() },
        });

    const getProcessResponseData = () => {
        const [payload] = mockConfirmTradeThunk.mock.calls[0] as [any];

        return payload.processResponseData as (response: unknown) => Promise<void>;
    };

    describe('canProceed', () => {
        it('is false when isLoading is true', async () => {
            const store = getInitializedStore({ isLoading: true, withFullState: true });
            const { result } = await renderHook(store);

            expect(result.current.canProceed).toBe(false);
        });

        it('is false when receive address or account key is missing', async () => {
            const store = getInitializedStore({ withFullState: false });
            const { result } = await renderHook(store);

            expect(result.current.canProceed).toBe(false);
        });

        it('is true when not loading and all required state is set', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            expect(result.current.canProceed).toBe(true);
        });
    });

    describe('confirmTrade', () => {
        it('dispatches confirmTradeThunk with correct address and account when canProceed is true', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            expect(mockConfirmTradeThunk).toHaveBeenCalledWith(
                expect.objectContaining({
                    address: receiveAddress,
                    account: expect.objectContaining({ key: btc1NormalAccount.key }),
                }),
            );
        });

        it('does not dispatch confirmTradeThunk when canProceed is false', async () => {
            const store = getInitializedStore({ isLoading: true, withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            expect(mockConfirmTradeThunk).not.toHaveBeenCalled();
        });

        it('does not request form reset before the trade is confirmed', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            expect(store.getState().wallet.trading.formResetRequestedFor).toBeUndefined();
        });
    });

    describe('handleTradeResponse', () => {
        const tradeForm = {
            form: { action: 'https://example.com', body: {}, method: 'POST' },
        };

        it('opens browser before the trade detail when tradeForm is present', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            mockOpenBrowserForFormData.mockImplementationOnce(() => {
                expect(mockOpenTradeDetail).not.toHaveBeenCalled();

                return Promise.resolve();
            });

            await act(async () => {
                await getProcessResponseData()({
                    trade: { paymentId: 'pay-123', orderId: 'order-123' },
                    tradeForm,
                });
            });

            expect(mockOpenBrowserForFormData).toHaveBeenCalledTimes(1);
            expect(mockOpenTradeDetail).toHaveBeenCalledTimes(1);
            expect(mockOpenTradeDetail).toHaveBeenCalledWith({
                orderId: 'order-123',
                tradingType: 'buy',
            });
        });

        it('requests buy form reset before opening the trade detail', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            mockOpenTradeDetail.mockImplementationOnce(() => {
                expect(store.getState().wallet.trading.formResetRequestedFor).toBe('buy');
            });

            await act(async () => {
                await getProcessResponseData()({
                    trade: { orderId: 'order-123' },
                });
            });

            expect(mockOpenTradeDetail).toHaveBeenCalledTimes(1);
            expect(store.getState().wallet.trading.formResetRequestedFor).toBe('buy');
        });

        it('opens the trade detail before clearing Redux state', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            mockOpenTradeDetail.mockImplementationOnce(() => {
                expect(store.getState().wallet.trading.buy.selectedQuote).toBeDefined();
            });

            await act(async () => {
                await getProcessResponseData()({
                    trade: { orderId: 'order-123' },
                    tradeForm,
                });
            });

            expect(mockOpenTradeDetail).toHaveBeenCalledTimes(1);
            expect(store.getState().wallet.trading.buy.selectedQuote).toBeUndefined();
        });

        it('opens trade detail without opening browser when tradeForm is absent', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            await act(async () => {
                await getProcessResponseData()({
                    trade: { paymentId: 'pay-123', orderId: 'order-123' },
                });
            });

            expect(mockOpenBrowserForFormData).not.toHaveBeenCalled();
            expect(mockOpenTradeDetail).toHaveBeenCalledTimes(1);
        });

        it('only closes the trading flow when the trade has no order id', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            await act(async () => {
                await getProcessResponseData()({ trade: { paymentId: 'pay-123' } });
            });

            expect(mockOpenTradeDetail).not.toHaveBeenCalled();
            expect(mockCloseTradingFlow).toHaveBeenCalledTimes(1);
            expect(store.getState().wallet.trading.buy.selectedQuote).toBeUndefined();
        });
    });

    describe('analytics', () => {
        it('reports buy-preview continue when confirmTrade is called and canProceed is true', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            expect(mockReport).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: events.tradingBuyEvent.name,
                    payload: expect.objectContaining({
                        step: 'buy-preview',
                        action: 'continue',
                        exchangeName: 'mercuryo',
                    }),
                }),
            );
        });

        it('does not report analytics when canProceed is false', async () => {
            const store = getInitializedStore({ isLoading: true, withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            expect(mockReport).not.toHaveBeenCalled();
        });

        it('triggerAnalyticsTradeConfirmation reports tradingConfirmTradeEvent', async () => {
            const store = getInitializedStore({ withFullState: true });
            const { result } = await renderHook(store);

            await act(() => {
                result.current.confirmTrade();
            });

            const [payload] = mockConfirmTradeThunk.mock.calls[0] as [any];
            payload.triggerAnalyticsTradeConfirmation();

            expect(mockReport).toHaveBeenCalledWith({
                type: events.tradingConfirmTradeEvent.name,
                payload: { type: 'buy' },
            });
        });
    });
});
