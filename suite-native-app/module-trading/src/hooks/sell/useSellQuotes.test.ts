import { type Store } from '@reduxjs/toolkit';

import {
    TRADE_API_RELOAD_QUOTES_AFTER_SECONDS,
    tradingActions,
    tradingSellActions,
} from '@suite-common/trading';
import { type AccountsRootState, type WalletSettingsRootState } from '@suite-common/wallet-core';
import { act, renderHookWithStoreProvider } from '@suite-native/test-utils-store';
import {
    banxaCreditCardSellQuote,
    bnbAsset,
    getBtcAccount,
    getEthAccount,
    sellQuotes,
    usdcAsset,
} from '@suite-native/trading-fixtures';
import { type TradingRootState } from '@suite-native/trading-state';
import { type SellFormValues } from '@suite-native/trading-types';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import { useSellForm } from './useSellForm';
import { useSellQuotes } from './useSellQuotes';
import {
    createTradingTestQueryClient,
    createTradingTestStore,
} from '../../test-utils/tradingTestUtils';

type State = TradingRootState & AccountsRootState & WalletSettingsRootState;

const mockDebounce = (fn: () => unknown) => fn();

const btc1Account = getBtcAccount({ descriptor: asAccountDescriptor('btc1normal') });
const eth1Account = getEthAccount({ descriptor: asAccountDescriptor('eth1normal') });

jest.mock('@trezor/react-utils', () => {
    const originalModule = jest.requireActual('@trezor/react-utils');

    return {
        ...originalModule,
        useDebounce: () => mockDebounce,
    };
});

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    sellThunks: {
        handleRequestThunk: (payload: unknown) => ({
            type: 'handleRequestThunkMock',
            payload,
        }),
    },
}));

describe('useSellQuotes', () => {
    const getInitializedStore = () =>
        createTradingTestStore({
            tradeType: 'sell',
            overrides: {
                wallet: {
                    trading: { sell: { tradingAccountKey: btc1Account.key } },
                },
            },
        });

    const renderUseSellQuotes = (store: Store<State>) =>
        renderHookWithStoreProvider(
            () => {
                const form = useSellForm();
                useSellQuotes(form);

                return form;
            },
            { services: { store, queryClient: createTradingTestQueryClient() } },
        );

    afterEach(() => {
        jest.useRealTimers();
    });

    it('should query quotes once all required data is selected', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseSellQuotes(store);

        await act(() => {
            result.current.setValue('sendAsset', usdcAsset);
            result.current.setValue('fiatCurrency', 'usd');
            result.current.setValue('amountInCrypto', true);
        });
        await act(async () => {
            result.current.setValue('cryptoStringAmount', '1');
            // allow validations to run
            await Promise.resolve();
        });

        expect(dispatchSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'handleRequestThunkMock',
            }),
        );
    });

    it.each<string>(['0', '-1'])(
        'should not query quotes when amount is zero or less',
        async amount => {
            const store = getInitializedStore();
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const { result } = await renderUseSellQuotes(store);

            await act(() => {
                result.current.setValue('sendAsset', bnbAsset);
                result.current.setValue('fiatCurrency', 'usd');
            });
            await act(async () => {
                result.current.setValue('cryptoStringAmount', amount);
                // allow validations to run
                await Promise.resolve();
            });

            expect(dispatchSpy).not.toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'handleRequestThunkMock',
                }),
            );
        },
    );

    it('should accept amount in fiat when requested', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseSellQuotes(store);

        await act(() => {
            result.current.setValue('sendAsset', usdcAsset);
            result.current.setValue('fiatCurrency', 'usd');
            result.current.setValue('amountInCrypto', false);
        });
        await act(async () => {
            result.current.setValue('fiatStringAmount', '100');
            // allow validations to run
            await Promise.resolve();
        });

        expect(dispatchSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'handleRequestThunkMock',
            }),
        );
    });

    it('should clear sell state on unmount', async () => {
        const store = getInitializedStore();
        store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { unmount } = await renderUseSellQuotes(store);

        await unmount();

        expect(dispatchSpy).toHaveBeenCalledWith({
            payload: undefined,
            type: 'tradingSell/clearState',
        });
    });

    it.each([
        ['fiatStringAmount', '1000'],
        ['country', 'CZ'],
        ['sendAccount', getBtcAccount({ descriptor: asAccountDescriptor('btcAccount2') })],
    ] as [keyof SellFormValues, SellFormValues[keyof SellFormValues]][])(
        'should re-fetch quotes on %s value change',
        async (field, value) => {
            const store = getInitializedStore();
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const { result } = await renderUseSellQuotes(store);
            await act(() => {
                result.current.setValue('sendAsset', usdcAsset);
                result.current.setValue('fiatCurrency', 'usd');
            });
            await act(async () => {
                result.current.setValue('fiatStringAmount', '100');
                // allow validations to run
                await Promise.resolve();
            });

            dispatchSpy.mockClear();
            await act(() => {
                result.current.setValue(field, value);
            });

            expect(dispatchSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'handleRequestThunkMock',
                }),
            );
        },
    );

    it.each([
        ['minimum', { minFiat: '100' }, '50'],
        ['maximum', { maxFiat: '100' }, '150'],
    ])(
        'should query quotes and keep the error when amount is outside the %s limit',
        async (_, limits, amount) => {
            const store = getInitializedStore();
            const dispatchSpy = jest.spyOn(store, 'dispatch');
            const { result } = await renderUseSellQuotes(store);

            await act(async () => {
                store.dispatch(tradingSellActions.setAmountLimits({ currency: 'USD', ...limits }));
                result.current.setValue('sendAsset', usdcAsset);
                result.current.setValue('fiatCurrency', 'usd');
                result.current.setValue('fiatStringAmount', '100');
                await result.current.trigger();
            });
            dispatchSpy.mockClear();

            await act(async () => {
                result.current.setValue('fiatStringAmount', amount);
                await result.current.trigger();
            });

            expect(result.current.getFieldState('fiatStringAmount').invalid).toBe(true);
            expect(dispatchSpy).toHaveBeenCalledWith(
                expect.objectContaining({ type: 'handleRequestThunkMock' }),
            );
        },
    );

    it('should re-fetch quotes when re-fetch time elapsed', async () => {
        jest.useFakeTimers();
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseSellQuotes(store);
        await act(() => {
            result.current.setValue('sendAsset', usdcAsset);
            result.current.setValue('fiatCurrency', 'usd');
        });

        await act(async () => {
            result.current.setValue('fiatStringAmount', '100');
            // allow validations to run
            await Promise.resolve();
        });

        await act(() => {
            store.dispatch(tradingActions.setRefetchQuotesTimestamp(Date.now()));
        });
        dispatchSpy.mockClear();

        await act(() => {
            jest.advanceTimersByTime(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);
        });

        expect(dispatchSpy).toHaveBeenCalledTimes(1);
        expect(dispatchSpy).toHaveBeenLastCalledWith(
            expect.objectContaining({
                type: 'handleRequestThunkMock',
            }),
        );
    });

    it('should not re-fetch quotes when re-fetch time elapsed but not all required data are available', async () => {
        jest.useFakeTimers();
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result, unmount } = await renderUseSellQuotes(store);

        await act(() => {
            result.current.setValue('fiatCurrency', 'usd');
        });

        await act(() => {
            store.dispatch(tradingActions.setRefetchQuotesTimestamp(Date.now()));
        });
        dispatchSpy.mockClear();

        await act(() => {
            jest.advanceTimersByTime(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);
        });

        expect(dispatchSpy).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: 'handleRequestThunkMock' }),
        );

        await unmount();
    });

    it('should clear quotes when data in form becomes invalid', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result, unmount } = await renderUseSellQuotes(store);

        await act(() => {
            result.current.setValue('sendAsset', usdcAsset);
            result.current.setValue('fiatCurrency', 'usd');
            result.current.setValue('fiatStringAmount', '100');
        });
        // handleRequestThunk is mocked, add quotes manually
        await act(async () => {
            store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
            // allow validations to run
            await Promise.resolve();
        });

        dispatchSpy.mockClear();
        // clear some value to make form invalid
        await act(() => {
            result.current.setValue('fiatStringAmount', undefined);
        });

        expect(dispatchSpy).toHaveBeenNthCalledWith(1, {
            payload: undefined,
            type: 'tradingSell/clearQuotesAndQuotesRequest',
        });
        expect(store.getState().wallet.trading.sell.quotes).toEqual([]);

        // unmount hook to avoid unintentional rerenders
        await unmount();
    });

    it('should not clear quotes when error is from quote', async () => {
        const sellQuoteWithTooHighCryptoAmount = {
            ...banxaCreditCardSellQuote,
            cryptoStringAmount: '2',
        };
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseSellQuotes(store);

        await act(() => {
            store.dispatch(tradingSellActions.setTradingAccountKey(eth1Account.key));
            result.current.setValue('sendAsset', usdcAsset);
            result.current.setValue('fiatCurrency', 'usd');
            result.current.setValue('amountInCrypto', false);
            result.current.setValue('fiatStringAmount', '100');
        });
        // handleRequestThunk is mocked, add quotes manually
        await act(async () => {
            store.dispatch(tradingSellActions.saveQuotes([sellQuoteWithTooHighCryptoAmount]));
            // allow validations to run
            await Promise.resolve();
        });

        dispatchSpy.mockClear();
        expect(store.getState().wallet.trading.sell.quotes).toEqual([
            sellQuoteWithTooHighCryptoAmount,
        ]);
        expect(result.current.getValues('quote')).toEqual(sellQuoteWithTooHighCryptoAmount);

        // make sure form has an error
        const { invalid } = result.current.getFieldState('cryptoStringAmount');
        expect(invalid).toBe(true);
    });

    it('should not clear quotes when fiat quote exceeds max spendable amount', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseSellQuotes(store);

        await act(() => {
            result.current.setValue('sendAsset', usdcAsset);
            result.current.setValue('fiatCurrency', 'usd');
            result.current.setValue('amountInCrypto', false);
            result.current.setValue('fiatStringAmount', '100');
        });
        await act(async () => {
            store.dispatch(tradingSellActions.saveQuotes(sellQuotes));
            // allow validations to run
            await Promise.resolve();
        });

        dispatchSpy.mockClear();
        await act(async () => {
            result.current.setError('cryptoStringAmount', {
                type: 'network-reserve',
                message: 'Not enough balance to cover fees',
            });
            // allow validations to run
            await Promise.resolve();
        });

        expect(dispatchSpy).not.toHaveBeenCalledWith({
            payload: undefined,
            type: 'tradingSell/clearQuotesAndQuotesRequest',
        });
        expect(store.getState().wallet.trading.sell.quotes).toEqual(sellQuotes);
    });

    it('should not query quotes when form contains error', async () => {
        const store = getInitializedStore();
        const dispatchSpy = jest.spyOn(store, 'dispatch');
        const { result } = await renderUseSellQuotes(store);

        await act(async () => {
            result.current.setValue('sendAsset', usdcAsset);
            result.current.setValue('fiatCurrency', 'usd');
            result.current.setValue('amountInCrypto', true);
            result.current.setValue('cryptoStringAmount', '1');
            // allow validations to run
            await Promise.resolve();
        });

        dispatchSpy.mockClear();
        await act(async () => {
            result.current.setError('cryptoStringAmount', {
                type: 'manual',
                message: 'Some error',
            });
            // allow validations to run
            await Promise.resolve();
        });

        expect(dispatchSpy).not.toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'handleRequestThunkMock',
            }),
        );
    });
});
