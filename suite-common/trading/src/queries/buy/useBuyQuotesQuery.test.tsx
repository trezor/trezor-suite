import { type PropsWithChildren } from 'react';
import { useStore } from 'react-redux';

import { combineReducers } from '@reduxjs/toolkit';
import { type BuyTrade, type BuyTradeQuoteRequest } from 'invity-api';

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

import { type BuyQuote } from './buyQuote';
import { getBuyQuotesQueryOptions } from './buyQuotesQueryOptions';
import { useBuyFormQuote } from './useBuyFormQuote';
import { useBuyQuotesQuery } from './useBuyQuotesQuery';
import {
    mockBuyCatalog,
    mockBuyInfoCatalog,
    mockBuyRequest,
    mockRawBuyQuote,
    mockTradingQueryClient,
} from '../../../mocks';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import { type BuyFormSelectorState } from '../../forms/buy/buyFormSelectors';
import { buyFormActions } from '../../forms/buy/buyFormSlice';
import { quotesReceived } from '../../forms/tradingFormsActions';
import { tradingFormsReducer } from '../../forms/tradingFormsReducer';
import { type TradingState, tradingCommonReducer } from '../../reducers/tradingCommonReducer';
import { selectTradeApiInstallSalt } from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { createInstallTradeApiKey, createSaltedTradeApiKey } from '../../utils/tradeApiSaltUtils';
import {
    type TradingInfoCatalog,
    getTradingInfoCatalogQueryOptions,
} from '../catalogs/useTradingInfoCatalogQuery';

jest.mock('../../forms/buy/buyFormSelectors', () => ({
    ...jest.requireActual('../../forms/buy/buyFormSelectors'),
    selectBuyFormAmountError: jest.fn(),
}));

const quotes = [mockRawBuyQuote(), mockRawBuyQuote({ exchange: 'provider2', rate: 2 })];

const getProviderIds = (buyQuotes: BuyQuote[] | undefined) =>
    buyQuotes?.map(({ provider }) => provider.id);

const receiveAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

type TestState = {
    tradingForms: ReturnType<typeof tradingFormsReducer>;
    wallet: { trading: TradingState; accounts: Account[] };
};

type DebounceParams = {
    request?: BuyTradeQuoteRequest;
    receiveAccountKey?: AccountKey;
};

const renderWithBuyForm = <Result,>(callback: () => Result) => {
    const queryClient = mockTradingQueryClient({
        infoCatalog: mockBuyInfoCatalog,
        buyCatalog: mockBuyCatalog('provider1', 'provider2'),
    });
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
        debounce: ({ request = mockBuyRequest, receiveAccountKey }: DebounceParams = {}) =>
            act(() => {
                services.store.dispatch(
                    buyFormActions.quotesRequestDebounced({ request, receiveAccountKey }),
                );
            }),
        queryClient,
        dispatch: services.store.dispatch,
        getActions: services.store.getActions,
        getState: services.store.getState,
    };
};

describe('useBuyQuotesQuery', () => {
    let fetchBuyQuotes: jest.SpyInstance;

    beforeEach(() => {
        fetchBuyQuotes = jest.spyOn(tradeApi, 'fetchBuyQuotes').mockResolvedValue(quotes);
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('fetches the quotes of the debounced request', async () => {
        const { result, debounce } = renderWithBuyForm(() => useBuyQuotesQuery().data);

        await debounce();

        await waitFor(() =>
            expect(getProviderIds(result.current)).toEqual(['provider1', 'provider2']),
        );
        expect(fetchBuyQuotes).toHaveBeenCalledWith(mockBuyRequest, expect.any(AbortSignal));
    });

    it('fetches nothing while no request is debounced', async () => {
        const { result } = renderWithBuyForm(() => useBuyQuotesQuery().isFetching);

        await act(() => Promise.resolve());

        expect(result.current).toBe(false);
        expect(fetchBuyQuotes).not.toHaveBeenCalled();
    });

    it('refreshes the quotes once per interval however many components mount, and when', async () => {
        jest.useFakeTimers();
        const { mount, debounce } = renderWithBuyForm(() => {
            useBuyQuotesQuery();
            useBuyFormQuote();
        });

        await debounce();
        await act(() => jest.advanceTimersByTimeAsync(10_000));
        // A component that mounts later, as the provider picker in its modal does.
        mount(() => useBuyFormQuote());
        await act(() =>
            jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000),
        );

        expect(fetchBuyQuotes).toHaveBeenCalledTimes(2);
    });

    it('stops refreshing when the form offers no quote', async () => {
        jest.useFakeTimers();
        fetchBuyQuotes.mockResolvedValue([]);
        const { debounce } = renderWithBuyForm(() => useBuyQuotesQuery());

        await debounce();
        await act(() =>
            jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000 * 2),
        );

        expect(fetchBuyQuotes).toHaveBeenCalledTimes(1);
    });

    it('salts the trade API key with the receive account of the request', async () => {
        const setApiKey = jest.spyOn(tradeApi, 'setApiKey');
        const { debounce, getState } = renderWithBuyForm(() => useBuyQuotesQuery());

        await debounce({ receiveAccountKey: receiveAccount.key });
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
        const { debounce, getState } = renderWithBuyForm(() => useBuyQuotesQuery());

        await debounce();
        await waitFor(() => expect(fetchBuyQuotes).toHaveBeenCalled());

        expect(setApiKey).toHaveBeenCalledWith(
            createInstallTradeApiKey(selectTradeApiInstallSalt(getState()) ?? ''),
        );
    });

    it('keeps the previous quotes while a new request loads', async () => {
        const { result, debounce } = renderWithBuyForm(() => useBuyQuotesQuery().data);
        await debounce();
        await waitFor(() => expect(result.current).toHaveLength(2));
        fetchBuyQuotes.mockReturnValue(new Promise(() => {}));

        await debounce({ request: { ...mockBuyRequest, fiatStringAmount: '200' } });

        expect(fetchBuyQuotes).toHaveBeenCalledTimes(2);
        expect(result.current).toHaveLength(2);
    });

    it('drops the quotes when the request is cleared', async () => {
        const { result, debounce, dispatch } = renderWithBuyForm(() => useBuyQuotesQuery().data);
        await debounce();
        await waitFor(() => expect(result.current).toHaveLength(2));

        act(() => {
            dispatch(buyFormActions.quotesRequestDebounced(undefined));
        });

        expect(result.current).toBeUndefined();
    });

    it('drops the quotes when a refresh fails until the next one succeeds', async () => {
        jest.useFakeTimers();
        const { result, debounce } = renderWithBuyForm(() => useBuyQuotesQuery().data);
        const waitForRefresh = () =>
            act(() => jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000));
        await debounce();
        // Past the first fetch, so every refresh settles within the interval the test waits for.
        await act(() => jest.advanceTimersByTimeAsync(1_000));
        expect(result.current).toHaveLength(2);

        fetchBuyQuotes.mockRejectedValueOnce(new Error('Quotes failed'));
        await waitForRefresh();
        expect(result.current).toBeUndefined();

        await waitForRefresh();
        expect(result.current).toHaveLength(2);
    });

    it('dispatches the received quotes with the amount input of the form', async () => {
        const { debounce, dispatch, getActions } = renderWithBuyForm(() => useBuyQuotesQuery());
        dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'base-currency' }));

        await debounce();

        await waitFor(() =>
            expect(getActions()).toContainEqual(
                quotesReceived({ type: 'buy', count: 2, input: 'base-currency' }),
            ),
        );
    });

    it('counts only the received quotes the form can offer', async () => {
        fetchBuyQuotes.mockResolvedValue([...quotes, mockRawBuyQuote({ exchange: 'unknown' })]);
        const { debounce, getActions } = renderWithBuyForm(() => useBuyQuotesQuery());

        await debounce();

        await waitFor(() =>
            expect(getActions()).toContainEqual(
                expect.objectContaining({
                    type: quotesReceived.type,
                    payload: expect.objectContaining({ count: 2 }),
                }),
            ),
        );
    });

    it('does not dispatch received quotes for a failed request', async () => {
        fetchBuyQuotes.mockRejectedValue(new Error('Quotes failed'));
        const { result, debounce, getActions } = renderWithBuyForm(
            () => useBuyQuotesQuery().isError,
        );

        await debounce();

        await waitFor(() => expect(result.current).toBe(true));
        expect(getActions()).not.toContainEqual(
            expect.objectContaining({ type: quotesReceived.type }),
        );
    });

    it('dispatches nothing for a request cancelled while a catalog loads', async () => {
        let resolveInfo: (value: TradingInfoCatalog) => void = () => {};
        jest.spyOn(tradeApi, 'getInfo').mockReturnValue(
            new Promise(resolve => {
                resolveInfo = resolve;
            }),
        );
        const { debounce, getActions, queryClient, unmount } = renderWithBuyForm(() =>
            useBuyQuotesQuery(),
        );
        queryClient.removeQueries({ queryKey: getTradingInfoCatalogQueryOptions().queryKey });
        await debounce();
        await waitFor(() => expect(fetchBuyQuotes).toHaveBeenCalled());

        unmount();
        await act(async () => {
            resolveInfo(mockBuyInfoCatalog);
            await new Promise(resolve => setTimeout(resolve, 0));
        });

        expect(getActions()).not.toContainEqual(
            expect.objectContaining({ type: buyFormActions.amountLimitsChanged.type }),
        );
        expect(getActions()).not.toContainEqual(
            expect.objectContaining({ type: quotesReceived.type }),
        );
    });

    it('dispatches nothing for a request the form no longer holds', async () => {
        const { result, debounce, getActions, queryClient } = renderWithBuyForm(() =>
            useStore<BuyFormSelectorState>(),
        );
        await debounce({ request: { ...mockBuyRequest, fiatStringAmount: '200' } });

        await queryClient.query(
            getBuyQuotesQueryOptions({
                debouncedQuotesRequest: { request: mockBuyRequest, receiveAccountKey: undefined },
                store: result.current,
            }),
        );

        expect(getActions()).not.toContainEqual(
            expect.objectContaining({ type: buyFormActions.amountLimitsChanged.type }),
        );
        expect(getActions()).not.toContainEqual(
            expect.objectContaining({ type: quotesReceived.type }),
        );
    });

    it('reports fetching while the quotes are being fetched', async () => {
        let resolveQuotes: (value: BuyTrade[]) => void = () => {};
        fetchBuyQuotes.mockReturnValue(
            new Promise(resolve => {
                resolveQuotes = resolve;
            }),
        );
        const { result, debounce } = renderWithBuyForm(() => useBuyQuotesQuery().isFetching);

        await debounce();
        expect(result.current).toBe(true);

        await act(async () => {
            resolveQuotes(quotes);
            await Promise.resolve();
        });

        await waitFor(() => expect(result.current).toBe(false));
    });
});
