import { type PropsWithChildren } from 'react';
import { useStore } from 'react-redux';

import { combineReducers } from '@reduxjs/toolkit';
import { type SellFiatTradeQuoteRequest } from 'invity-api';

import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { type SellQuote } from './sellQuote';
import { getSellQuotesQueryKey, getSellQuotesQueryOptions } from './sellQuotesQueryOptions';
import { useSellFormQuote } from './useSellFormQuote';
import { useSellQuotesQuery } from './useSellQuotesQuery';
import {
    mockBuyInfoCatalog,
    mockRawSellQuote,
    mockSellCatalog,
    mockSellRequest,
    mockTradingQueryClient,
} from '../../../mocks';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import {
    type SellFormSelectorState,
    selectSellFormAmountError,
    selectSellFormDebouncedQuotesRequest,
} from '../../forms/sell/sellFormSelectors';
import { sellFormActions } from '../../forms/sell/sellFormSlice';
import { quotesReceived } from '../../forms/tradingFormsActions';
import { tradingFormsReducer } from '../../forms/tradingFormsReducer';
import { type TradingState, tradingCommonReducer } from '../../reducers/tradingCommonReducer';
import { selectTradeApiInstallSalt } from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { createSaltedTradeApiKey } from '../../utils/tradeApiSaltUtils';
import {
    type TradingInfoCatalog,
    getTradingInfoCatalogQueryOptions,
} from '../catalogs/useTradingInfoCatalogQuery';

jest.mock('../../forms/sell/sellFormSelectors', () => ({
    ...jest.requireActual('../../forms/sell/sellFormSelectors'),
    selectSellFormAmountError: jest.fn(),
}));

const quotes = [
    mockRawSellQuote({ rate: 2 }),
    mockRawSellQuote({ exchange: 'provider2', rate: 1 }),
    mockRawSellQuote({ exchange: 'provider3', paymentMethod: 'creditCard', rate: 3 }),
];

const getProviderIds = (sellQuotes: SellQuote[] | undefined) =>
    sellQuotes?.map(({ provider }) => provider.id);

const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const otherAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    index: 1,
    descriptor: asAccountDescriptor('otherDescriptor'),
});

type TestState = {
    tradingForms: ReturnType<typeof tradingFormsReducer>;
    wallet: { trading: TradingState; accounts: Account[] };
};

const renderWithSellForm = <Result,>(callback: () => Result) => {
    const queryClient = mockTradingQueryClient({
        infoCatalog: mockBuyInfoCatalog,
        sellCatalog: mockSellCatalog('provider1', 'provider2', 'provider3'),
    });
    const { services } = createTestCompositionRoot<WithServices<QueryClientDep>, TestState>({
        reducer: combineReducers({
            tradingForms: tradingFormsReducer,
            wallet: combineReducers({
                trading: tradingCommonReducer,
                accounts: (accounts: Account[] = [account, otherAccount]) => accounts,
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
        mount: render,
        debounce: (
            request: SellFiatTradeQuoteRequest = mockSellRequest,
            accountKey = account.key,
        ) =>
            act(() => {
                services.store.dispatch(
                    sellFormActions.quotesRequestDebounced({ request, accountKey }),
                );
            }),
        queryClient,
        dispatch: services.store.dispatch,
        getActions: services.store.getActions,
        getState: services.store.getState,
    };
};

describe('useSellQuotesQuery', () => {
    let fetchSellQuotes: jest.SpyInstance;

    beforeEach(() => {
        fetchSellQuotes = jest.spyOn(tradeApi, 'fetchSellQuotes').mockResolvedValue(quotes);
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('fetches the quotes of the debounced request', async () => {
        const { result, debounce } = renderWithSellForm(() => useSellQuotesQuery().data);

        await debounce();

        await waitFor(() =>
            expect(getProviderIds(result.current)).toEqual(['provider1', 'provider2', 'provider3']),
        );
        expect(fetchSellQuotes).toHaveBeenCalledWith(mockSellRequest, expect.any(AbortSignal));
    });

    it('fetches nothing while no request is debounced', async () => {
        const { result } = renderWithSellForm(() => useSellQuotesQuery().isFetching);

        await act(() => Promise.resolve());

        expect(result.current).toBe(false);
        expect(fetchSellQuotes).not.toHaveBeenCalled();
    });

    it('refreshes the quotes once per interval however many components mount', async () => {
        jest.useFakeTimers();
        const { mount, debounce } = renderWithSellForm(() => {
            useSellQuotesQuery();
            useSellFormQuote();
        });

        await debounce();
        await act(() => jest.advanceTimersByTimeAsync(10_000));
        mount(() => useSellFormQuote());
        await act(() =>
            jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000),
        );

        expect(fetchSellQuotes).toHaveBeenCalledTimes(2);
    });

    it('stops refreshing and reports the limit when every quote failed on it', async () => {
        jest.useFakeTimers();
        fetchSellQuotes.mockResolvedValue([
            mockRawSellQuote({ error: 'Amount too low', minCrypto: 0.002 }),
        ]);
        const { debounce, getActions } = renderWithSellForm(() => useSellQuotesQuery());

        await debounce();
        await act(() =>
            jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000 * 2),
        );

        expect(fetchSellQuotes).toHaveBeenCalledTimes(1);
        expect(getActions()).toContainEqual(
            sellFormActions.amountLimitsChanged({ currency: 'BTC', minCrypto: '0.002' }),
        );
    });

    it('salts the trade API key with the account of the request', async () => {
        const setApiKey = jest.spyOn(tradeApi, 'setApiKey');
        const { debounce, getState } = renderWithSellForm(() => useSellQuotesQuery());

        await debounce();
        await waitFor(() => expect(fetchSellQuotes).toHaveBeenCalled());

        expect(setApiKey).toHaveBeenCalledWith(
            createSaltedTradeApiKey({
                salt: selectTradeApiInstallSalt(getState()) ?? '',
                descriptor: account.descriptor,
            }),
        );
    });

    it('fetches the same request again with the key of another account', async () => {
        const setApiKey = jest.spyOn(tradeApi, 'setApiKey');
        const { debounce, getState } = renderWithSellForm(() => useSellQuotesQuery());
        await debounce();
        await waitFor(() => expect(fetchSellQuotes).toHaveBeenCalledTimes(1));

        await debounce(mockSellRequest, otherAccount.key);

        await waitFor(() => expect(fetchSellQuotes).toHaveBeenCalledTimes(2));
        expect(setApiKey).toHaveBeenLastCalledWith(
            createSaltedTradeApiKey({
                salt: selectTradeApiInstallSalt(getState()) ?? '',
                descriptor: otherAccount.descriptor,
            }),
        );
    });

    it('keeps the previous quotes while a new request loads', async () => {
        const { result, debounce } = renderWithSellForm(() => useSellQuotesQuery().data);
        await debounce();
        await waitFor(() => expect(result.current).toHaveLength(3));
        fetchSellQuotes.mockReturnValue(new Promise(() => {}));

        await debounce({ ...mockSellRequest, cryptoStringAmount: '0.002' });

        expect(fetchSellQuotes).toHaveBeenCalledTimes(2);
        expect(result.current).toHaveLength(3);
    });

    it('drops the quotes when the request is cleared', async () => {
        const { result, debounce, dispatch } = renderWithSellForm(() => useSellQuotesQuery().data);
        await debounce();
        await waitFor(() => expect(result.current).toHaveLength(3));

        act(() => {
            dispatch(sellFormActions.quotesRequestDebounced(undefined));
        });

        expect(result.current).toBeUndefined();
    });

    it('offers no quotes for a failed request', async () => {
        fetchSellQuotes.mockRejectedValue(new Error('Quotes failed'));
        const { result, debounce, getActions } = renderWithSellForm(() => useSellQuotesQuery());

        await debounce();

        await waitFor(() => expect(result.current.isError).toBe(true));
        expect(result.current.data).toBeUndefined();
        expect(getActions()).not.toContainEqual(
            expect.objectContaining({ type: sellFormActions.amountLimitsChanged.type }),
        );
    });

    it('dispatches the received quotes with the amount input of the form', async () => {
        const { debounce, dispatch, getActions } = renderWithSellForm(() => useSellQuotesQuery());
        dispatch(sellFormActions.amountChanged({ amount: '100', amountInput: 'base-currency' }));

        await debounce();

        await waitFor(() =>
            expect(getActions()).toContainEqual(
                quotesReceived({ type: 'sell', count: 3, input: 'base-currency' }),
            ),
        );
    });

    it('dispatches nothing for a request cancelled while a catalog loads', async () => {
        let resolveInfo: (value: TradingInfoCatalog) => void = () => {};
        jest.spyOn(tradeApi, 'getInfo').mockReturnValue(
            new Promise(resolve => {
                resolveInfo = resolve;
            }),
        );
        const { debounce, getActions, queryClient, unmount } = renderWithSellForm(() =>
            useSellQuotesQuery(),
        );
        queryClient.removeQueries({ queryKey: getTradingInfoCatalogQueryOptions().queryKey });
        await debounce();
        await waitFor(() => expect(fetchSellQuotes).toHaveBeenCalled());

        unmount();
        await act(async () => {
            resolveInfo(mockBuyInfoCatalog);
            await new Promise(resolve => setTimeout(resolve, 0));
        });

        expect(getActions()).not.toContainEqual(
            expect.objectContaining({ type: sellFormActions.amountLimitsChanged.type }),
        );
    });

    it('dispatches nothing for a request the form no longer holds', async () => {
        const { result, debounce, getActions, queryClient } = renderWithSellForm(() =>
            useStore<SellFormSelectorState>(),
        );
        await debounce({ ...mockSellRequest, cryptoStringAmount: '0.002' });

        await queryClient.query(
            getSellQuotesQueryOptions({
                debouncedQuotesRequest: { request: mockSellRequest, accountKey: account.key },
                store: result.current,
            }),
        );

        expect(getActions()).not.toContainEqual(
            expect.objectContaining({ type: sellFormActions.amountLimitsChanged.type }),
        );
    });
});

describe('useSellFormQuote', () => {
    beforeEach(() => {
        jest.mocked(selectSellFormAmountError).mockReturnValue(undefined);
        jest.spyOn(tradeApi, 'fetchSellQuotes').mockResolvedValue(quotes);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('offers the first quote of the highest rate payment method until one is chosen', async () => {
        const { result, debounce, dispatch } = renderWithSellForm(() => useSellFormQuote());

        await debounce();
        await waitFor(() => expect(result.current.quote?.provider.id).toBe('provider3'));

        act(() => {
            dispatch(sellFormActions.paymentMethodChanged({ paymentMethod: 'bankTransfer' }));
        });
        expect(result.current.quote?.provider.id).toBe('provider1');

        act(() => {
            dispatch(sellFormActions.providerChanged({ provider: 'provider2' }));
        });
        expect(result.current.quote?.provider.id).toBe('provider2');
    });

    it('loads from the first change of the inputs and has no offer without quotes', async () => {
        jest.mocked(tradeApi.fetchSellQuotes).mockResolvedValue([]);
        const { result, debounce, dispatch } = renderWithSellForm(() => useSellFormQuote());

        act(() => {
            dispatch(sellFormActions.quotesDebounceStarted());
        });
        expect(result.current).toMatchObject({ isLoading: true, hasNoOffer: false });

        await debounce();
        await waitFor(() =>
            expect(result.current).toMatchObject({ isLoading: false, hasNoOffer: true }),
        );
    });

    it('keeps the result of a request while the same request is fetched again', async () => {
        const fetchSellQuotes = jest.mocked(tradeApi.fetchSellQuotes).mockResolvedValue([]);
        const { result, debounce, queryClient, getState } = renderWithSellForm(() =>
            useSellFormQuote(),
        );
        await debounce();
        await waitFor(() => expect(result.current.hasNoOffer).toBe(true));
        fetchSellQuotes.mockReturnValue(new Promise(() => {}));

        act(() => {
            void queryClient.refetchQueries({
                queryKey: getSellQuotesQueryKey(selectSellFormDebouncedQuotesRequest(getState())),
            });
        });

        await waitFor(() => expect(result.current.isLoading).toBe(true));
        expect(result.current).toMatchObject({ isQuotePending: false, hasNoOffer: true });

        await debounce({ ...mockSellRequest, cryptoStringAmount: '2' });

        expect(result.current).toMatchObject({ isQuotePending: true, hasNoOffer: false });
    });
});
