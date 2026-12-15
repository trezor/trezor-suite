import { type Store } from '@reduxjs/toolkit';
import type { SellFiatTrade, SellFiatTradeResponse, SellProviderInfo } from 'invity-api';

import { tradingSellActions } from '@suite-common/trading';
import type { sellThunks } from '@suite-common/trading';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import { banxaCreditCardSellQuote, getBtcAccount } from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import { useSellFlow } from './useSellFlow';
import { createTradingTestStore } from '../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState;

// Store<State> captured arguments for testing side effects (processResponseData callback)
let capturedHandleTradeArgs: Parameters<typeof sellThunks.handleTradeThunk>[0] | null = null;

let mockSellProviders: Record<string, Pick<SellProviderInfo, 'flow'>> | undefined;

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    useTradingSellProviders: () => mockSellProviders,
    sellThunks: {
        handleTradeThunk: (args: unknown) => {
            capturedHandleTradeArgs = args as typeof capturedHandleTradeArgs;

            return {
                type: 'handleTradeThunkMock',
                payload: args,
            };
        },
    },
}));

const mockOpenBrowserAsync = jest.fn();

jest.mock('expo-web-browser', () => {
    const originalModule = jest.requireActual('expo-web-browser');

    return {
        ...originalModule,
        openBrowserAsync: (...args: unknown[]) => mockOpenBrowserAsync(...args),
    };
});

jest.mock('../general/useTradingTransaction', () => ({
    useTradingTransaction: () => ({
        txnErrorString: null,
        composeTradingTransaction: jest.fn(),
        signAndSendTransaction: jest.fn(),
        serializedTx: undefined,
        resolveTransactionSendConsent: jest.fn(),
        isTransactionSendConsentRequested: false,
    }),
}));

const btc1Account = getBtcAccount({ descriptor: asAccountDescriptor('btc1normal') });
const btc1AccountKey = btc1Account.key;
const services: NativeAnalyticsDep = {
    analytics: mockNativeAnalytics(),
};

describe('useSellFlow', () => {
    let store: Store<State>;

    const renderUseSellFlow = () =>
        renderHookWithStoreProvider(() => useSellFlow(), {
            services: { ...services, store },
        });

    beforeEach(() => {
        store = createTradingTestStore({ tradeType: 'sell' });

        capturedHandleTradeArgs = null;
        mockSellProviders = undefined;
        jest.clearAllMocks();

        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    describe('doSellTrade', () => {
        it('should dispatch handleTradeThunk with correct parameters', async () => {
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const trade = banxaCreditCardSellQuote;

            // Set up required state
            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(tradingSellActions.saveSelectedQuote(trade));
            });

            const { result } = await renderUseSellFlow();

            await act(async () => {
                await result.current.doSellTrade(trade);
            });

            // Verify dispatch was called with the thunk
            expect(dispatchSpy).toHaveBeenCalledWith({
                type: 'handleTradeThunkMock',
                payload: expect.objectContaining({
                    trade,
                    account: expect.objectContaining({
                        key: btc1AccountKey,
                    }),
                    returnUrl: expect.stringContaining('trezorsuite://trading'),
                    processResponseData: expect.any(Function),
                }),
            });
        });

        it('should not dispatch thunk if sendAccount is missing', async () => {
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const trade = banxaCreditCardSellQuote;

            // Set up quote but not account
            await act(() => {
                store.dispatch(tradingSellActions.saveSelectedQuote(trade));
                // Explicitly clear trading account key
                store.dispatch(tradingSellActions.setTradingAccountKey(undefined));
            });

            const { result } = await renderUseSellFlow();

            await act(async () => {
                await result.current.doSellTrade(trade);
            });

            // Verify dispatch was NOT called with handleTradeThunk
            expect(dispatchSpy).not.toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'handleTradeThunkMock',
                }),
            );
        });

        it('should dispatch thunk even when selectedQuote is not set (uses passed trade)', async () => {
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const trade = banxaCreditCardSellQuote;

            // Set up account but not selectedQuote
            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(tradingSellActions.saveSelectedQuote(undefined));
            });

            const { result } = await renderUseSellFlow();

            await act(async () => {
                await result.current.doSellTrade(trade);
            });

            // Should still work because trade is passed as parameter
            expect(dispatchSpy).toHaveBeenCalledWith({
                type: 'handleTradeThunkMock',
                payload: expect.objectContaining({
                    trade,
                }),
            });
        });
    });

    describe('requestTradeWhenRequired', () => {
        it('should call doSellTrade when quoteId is empty', async () => {
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const trade = { ...banxaCreditCardSellQuote, quoteId: '' };

            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(tradingSellActions.saveSelectedQuote(trade));
            });

            const { result } = await renderUseSellFlow();

            await act(async () => {
                await result.current.requestTradeWhenRequired();
            });

            expect(dispatchSpy).toHaveBeenCalledWith({
                type: 'handleTradeThunkMock',
                payload: expect.objectContaining({
                    trade,
                }),
            });
        });

        it('should call doSellTrade for a bank account provider even when the quote has a quoteId', async () => {
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const trade = { ...banxaCreditCardSellQuote, quoteId: 'test-quote-id' };

            mockSellProviders = { [trade.exchange]: { flow: 'BANK_ACCOUNT' } };

            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(tradingSellActions.saveSelectedQuote(trade));
            });

            const { result } = await renderUseSellFlow();

            await act(async () => {
                await result.current.requestTradeWhenRequired();
            });

            expect(dispatchSpy).toHaveBeenCalledWith({
                type: 'handleTradeThunkMock',
                payload: expect.objectContaining({
                    trade,
                }),
            });
        });

        it('should not call doSellTrade when the quote of a payment gate provider has a quoteId', async () => {
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const trade = { ...banxaCreditCardSellQuote, quoteId: 'test-quote-id' };

            mockSellProviders = { [trade.exchange]: { flow: 'PAYMENT_GATE' } };

            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(tradingSellActions.saveSelectedQuote(trade));
            });

            const { result } = await renderUseSellFlow();

            await act(async () => {
                await result.current.requestTradeWhenRequired();
            });

            expect(dispatchSpy).not.toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'handleTradeThunkMock',
                }),
            );
        });

        it('should not call doSellTrade if selectedQuote is missing', async () => {
            const dispatchSpy = jest.spyOn(store, 'dispatch');

            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(tradingSellActions.saveSelectedQuote(undefined));
            });

            const { result } = await renderUseSellFlow();

            await act(async () => {
                await result.current.requestTradeWhenRequired();
            });

            expect(dispatchSpy).not.toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'handleTradeThunkMock',
                }),
            );
        });
    });

    describe('handleBrowser', () => {
        it('should navigate to browser when processResponseData is called with form data', async () => {
            const trade = banxaCreditCardSellQuote;

            await act(() => {
                store.dispatch(tradingSellActions.setTradingAccountKey(btc1AccountKey));
                store.dispatch(tradingSellActions.saveSelectedQuote(trade));
            });

            const { result } = await renderUseSellFlow();

            await act(async () => {
                await result.current.doSellTrade(trade);
            });

            const mockResponse: SellFiatTradeResponse = {
                tradeForm: {
                    form: {
                        formMethod: 'GET',
                        formAction: 'https://example.com/form',
                        fields: {},
                    },
                },
                trade: {
                    orderId: 'order_id_0',
                    exchange: 'banxa-sell',
                } as SellFiatTrade,
            };

            // Call processResponseData - capturedHandleTradeArgs is set during mock
            expect(capturedHandleTradeArgs).toBeTruthy();
            await act(() => {
                capturedHandleTradeArgs!.processResponseData(mockResponse);
            });

            expect(mockOpenBrowserAsync).toHaveBeenCalledTimes(1);
            expect(mockOpenBrowserAsync).toHaveBeenCalledWith(
                'https://example.com/form',
                expect.any(Object),
            );
        });
    });
});
