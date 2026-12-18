import { type PropsWithChildren } from 'react';

import { combineReducers } from '@reduxjs/toolkit';
import { type BuyTrade, type BuyTradeQuoteRequest, type CryptoId } from 'invity-api';

import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import {
    useTradingBuyFormQuote,
    useTradingBuyQuotes,
    useTradingBuyQuotesPerPaymentMethod,
    useTradingBuyQuotesRefresh,
} from './useTradingBuyQuotes';
import { mockTradingQueryClient } from '../../../mocks';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import { buyFormActions } from '../../forms/buy/buyFormSlice';
import { tradingFormsReducer } from '../../forms/tradingFormsReducer';
import { type TradingState, tradingCommonReducer } from '../../reducers/tradingCommonReducer';
import { selectTradeApiInstallSalt } from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { createInstallTradeApiKey, createSaltedTradeApiKey } from '../../utils/tradeApiSaltUtils';

const request: BuyTradeQuoteRequest = {
    wantCrypto: false,
    fiatStringAmount: '100',
    fiatCurrency: 'EUR',
    receiveCurrency: 'bitcoin' as CryptoId,
    country: 'CZ',
};

const mockQuote = (quote: Partial<BuyTrade> = {}): BuyTrade => ({
    exchange: 'provider1',
    paymentMethod: 'creditCard',
    paymentMethodName: 'Credit card',
    rate: 1,
    ...quote,
});

const best = mockQuote();
const chosen = mockQuote({ exchange: 'provider2', rate: 2 });
const quotes = [best, chosen];

const receiveAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

type TestState = {
    tradingForms: ReturnType<typeof tradingFormsReducer>;
    wallet: { trading: TradingState; accounts: Account[] };
};

const renderWithBuyForm = <Result,>(callback: () => Result) => {
    const queryClient = mockTradingQueryClient();
    const { services } = createTestCompositionRoot<WithServices<QueryClientDep>, TestState>({
        reducer: combineReducers({
            tradingForms: tradingFormsReducer,
            wallet: combineReducers({
                trading: tradingCommonReducer,
                accounts: (accounts: Account[] = [receiveAccount]) => accounts,
            }),
        }),
        services: () => ({ queryClient }),
    });
    const wrapper = ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const render = <MountedResult,>(mountedCallback: () => MountedResult) =>
        renderHookWithStoreProvider(mountedCallback, { services, wrapper });

    return {
        ...render(callback),
        // Another component of the same form, mounted when the test calls it.
        mount: render,
        debounce: (receiveAccountKey?: AccountKey) =>
            act(() => {
                services.store.dispatch(
                    buyFormActions.quotesRequestDebounced({ request, receiveAccountKey }),
                );
            }),
        dispatch: services.store.dispatch,
        getState: services.store.getState,
    };
};

describe('useTradingBuyQuotesRefresh', () => {
    let fetchBuyQuotes: jest.SpyInstance;

    beforeEach(() => {
        fetchBuyQuotes = jest.spyOn(tradeApi, 'fetchBuyQuotes').mockResolvedValue(quotes);
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('fetches the quotes of the debounced request for the readers', async () => {
        const { result, debounce } = renderWithBuyForm(() => {
            useTradingBuyQuotesRefresh();

            return useTradingBuyQuotesPerPaymentMethod().data;
        });

        await debounce();

        await waitFor(() => expect(result.current).toEqual([best]));
        expect(fetchBuyQuotes).toHaveBeenCalledWith(request, expect.any(AbortSignal));
    });

    it('fetches nothing while no request is debounced', async () => {
        const { result } = renderWithBuyForm(() => {
            useTradingBuyQuotesRefresh();

            return useTradingBuyQuotes().isFetching;
        });

        await act(() => Promise.resolve());

        expect(result.current).toBe(false);
        expect(fetchBuyQuotes).not.toHaveBeenCalled();
    });

    it('leaves fetching to it, so readers alone fetch nothing', async () => {
        const { result, debounce } = renderWithBuyForm(
            () => useTradingBuyQuotesPerPaymentMethod().data,
        );

        await debounce();

        expect(result.current).toBeUndefined();
        expect(fetchBuyQuotes).not.toHaveBeenCalled();
    });

    it('refreshes the quotes once per interval however many readers mount, and when', async () => {
        jest.useFakeTimers();
        const { mount, debounce } = renderWithBuyForm(() => {
            useTradingBuyQuotesRefresh();
            useTradingBuyQuotesPerPaymentMethod();
        });

        await debounce();
        await act(() => jest.advanceTimersByTimeAsync(10_000));
        // A reader that mounts later, as the provider picker in its modal does.
        mount(() => useTradingBuyFormQuote());
        await act(() =>
            jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000),
        );

        expect(fetchBuyQuotes).toHaveBeenCalledTimes(2);
    });

    it('stops refreshing when the form offers no quote', async () => {
        jest.useFakeTimers();
        fetchBuyQuotes.mockResolvedValue([]);
        const { debounce } = renderWithBuyForm(() => useTradingBuyQuotesRefresh());

        await debounce();
        await act(() =>
            jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000 * 2),
        );

        expect(fetchBuyQuotes).toHaveBeenCalledTimes(1);
    });

    it('does not re-render its component when the quotes arrive', async () => {
        let renderCount = 0;
        const { debounce } = renderWithBuyForm(() => {
            renderCount += 1;
            useTradingBuyQuotesRefresh();
        });

        await debounce();
        const renderCountAfterRequest = renderCount;
        await waitFor(() => expect(fetchBuyQuotes).toHaveBeenCalled());
        await act(() => Promise.resolve());

        expect(renderCount).toBe(renderCountAfterRequest);
    });

    it('salts the trade API key with the receive account of the request', async () => {
        const setApiKey = jest.spyOn(tradeApi, 'setApiKey');
        const { debounce, getState } = renderWithBuyForm(() => useTradingBuyQuotesRefresh());

        await debounce(receiveAccount.key);
        await waitFor(() => expect(fetchBuyQuotes).toHaveBeenCalled());

        expect(setApiKey).toHaveBeenCalledWith(
            createSaltedTradeApiKey({
                salt: selectTradeApiInstallSalt(getState()) ?? '',
                descriptor: receiveAccount.descriptor,
            }),
        );
    });

    it('uses the install trade API key without a receive account', async () => {
        const setApiKey = jest.spyOn(tradeApi, 'setApiKey');
        const { debounce, getState } = renderWithBuyForm(() => useTradingBuyQuotesRefresh());

        await debounce();
        await waitFor(() => expect(fetchBuyQuotes).toHaveBeenCalled());

        expect(setApiKey).toHaveBeenCalledWith(
            createInstallTradeApiKey(selectTradeApiInstallSalt(getState()) ?? ''),
        );
    });
});

describe('useTradingBuyFormQuote', () => {
    beforeEach(() => {
        jest.spyOn(tradeApi, 'fetchBuyQuotes').mockResolvedValue(quotes);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('follows the provider the user chooses', async () => {
        const { result, debounce, dispatch } = renderWithBuyForm(() => {
            useTradingBuyQuotesRefresh();

            return useTradingBuyFormQuote().data;
        });

        await debounce();
        await waitFor(() => expect(result.current).toEqual(best));

        act(() => {
            dispatch(buyFormActions.providerChanged({ provider: 'provider2' }));
        });

        expect(result.current).toEqual(chosen);
    });
});

describe('useTradingBuyQuotes', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('is true while the quotes are being fetched', async () => {
        let resolveQuotes: (value: BuyTrade[]) => void = () => {};
        jest.spyOn(tradeApi, 'fetchBuyQuotes').mockReturnValue(
            new Promise(resolve => {
                resolveQuotes = resolve;
            }),
        );
        const { result, debounce } = renderWithBuyForm(() => {
            useTradingBuyQuotesRefresh();

            return useTradingBuyQuotes().isFetching;
        });

        await debounce();
        expect(result.current).toBe(true);

        await act(async () => {
            resolveQuotes(quotes);
            await Promise.resolve();
        });

        await waitFor(() => expect(result.current).toBe(false));
    });
});
