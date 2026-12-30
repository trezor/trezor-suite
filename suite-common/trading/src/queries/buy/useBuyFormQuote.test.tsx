import { type PropsWithChildren } from 'react';

import { combineReducers } from '@reduxjs/toolkit';

import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { type WithServices } from '@trezor/redux-utils';

import { getBuyQuotesQueryKey } from './buyQuotesQueryOptions';
import { useBuyFormQuote } from './useBuyFormQuote';
import {
    mockBuyCatalog,
    mockBuyInfoCatalog,
    mockBuyRequest,
    mockRawBuyQuote,
    mockTradingQueryClient,
} from '../../../mocks';
import { selectBuyFormAmountError } from '../../forms/buy/buyFormSelectors';
import { buyFormActions } from '../../forms/buy/buyFormSlice';
import { type TradingFormsState, tradingFormsReducer } from '../../forms/tradingFormsReducer';
import {
    type TradingState,
    initialState as tradingInitialState,
} from '../../reducers/tradingCommonReducer';
import { tradeApi } from '../../tradeApi';

jest.mock('../../forms/buy/buyFormSelectors', () => ({
    ...jest.requireActual('../../forms/buy/buyFormSelectors'),
    selectBuyFormAmountError: jest.fn(),
}));

type TestState = {
    tradingForms: TradingFormsState;
    wallet: { trading: TradingState; accounts: Account[] };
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
                trading: (trading: TradingState = tradingInitialState) => trading,
                accounts: (accounts: Account[] = []) => accounts,
            }),
        }),
        services: () => ({ queryClient }),
    });
    const { result } = renderHookWithStoreProvider(callback, {
        services,
        wrapper: ({ children }: PropsWithChildren) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
    });
    const dispatch = (action: Parameters<typeof services.store.dispatch>[0]) =>
        act(() => {
            services.store.dispatch(action);
        });

    return {
        result,
        dispatch,
        refetchQuotes: () =>
            act(() => {
                void queryClient.refetchQueries({
                    queryKey: getBuyQuotesQueryKey(
                        services.store.getState().tradingForms.buy.debouncedQuotesRequest?.request,
                    ),
                });
            }),
        startDebounce: () => dispatch(buyFormActions.quotesDebounceStarted()),
        requestQuotes: (fiatStringAmount: string) =>
            dispatch(
                buyFormActions.quotesRequestDebounced({
                    request: { ...mockBuyRequest, fiatStringAmount },
                    receiveAccountKey: undefined,
                }),
            ),
    };
};

const setOnline = (isOnline: boolean) =>
    act(() => {
        window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'));
    });

let fetchBuyQuotes: jest.SpyInstance;

beforeEach(() => {
    jest.mocked(selectBuyFormAmountError).mockReturnValue(undefined);
    jest.spyOn(tradeApi, 'setApiKey').mockImplementation(() => {});
    fetchBuyQuotes = jest
        .spyOn(tradeApi, 'fetchBuyQuotes')
        .mockResolvedValue([
            mockRawBuyQuote(),
            mockRawBuyQuote({ exchange: 'provider2', rate: 2 }),
        ]);
});

afterEach(() => {
    setOnline(true);
    jest.restoreAllMocks();
});

describe('useBuyFormQuote', () => {
    it('follows the provider the user chooses', async () => {
        const { result, requestQuotes, dispatch } = renderWithBuyForm(useBuyFormQuote);

        requestQuotes('100');
        await waitFor(() => expect(result.current.quote?.provider.id).toBe('provider1'));

        dispatch(buyFormActions.providerChanged({ provider: 'provider2' }));

        expect(result.current.quote?.provider.id).toBe('provider2');
    });

    it('is loading from the start of the debounce until the quote arrives', async () => {
        const { result, startDebounce, requestQuotes } = renderWithBuyForm(useBuyFormQuote);
        expect(result.current).toMatchObject({ isLoading: false, hasNoOffer: false });

        startDebounce();
        expect(result.current.isLoading).toBe(true);
        requestQuotes('100');
        expect(result.current.isLoading).toBe(true);

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.quote?.provider.id).toBe('provider1');
        expect(result.current.hasNoOffer).toBe(false);
    });

    it('is loading while the quote of the previous amount stays', async () => {
        const { result, requestQuotes } = renderWithBuyForm(useBuyFormQuote);
        requestQuotes('100');
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        fetchBuyQuotes.mockReturnValue(new Promise(() => {}));

        requestQuotes('200');

        expect(result.current.quote?.provider.id).toBe('provider1');
        expect(result.current.isLoading).toBe(true);
    });

    it('has no offer when the request fails offline', async () => {
        const { result, requestQuotes } = renderWithBuyForm(useBuyFormQuote);
        fetchBuyQuotes.mockRejectedValue(new Error('Failed to fetch'));

        setOnline(false);
        requestQuotes('100');

        await waitFor(() => expect(result.current.hasNoOffer).toBe(true));
        expect(result.current.isLoading).toBe(false);
    });

    it('has no offer when the request returns no quotes', async () => {
        fetchBuyQuotes.mockResolvedValue([]);
        const { result, requestQuotes } = renderWithBuyForm(useBuyFormQuote);

        requestQuotes('100');
        expect(result.current.hasNoOffer).toBe(false);

        await waitFor(() => expect(result.current.hasNoOffer).toBe(true));
    });

    it('keeps the result of a request while the same request is fetched again', async () => {
        fetchBuyQuotes.mockResolvedValue([]);
        const { result, requestQuotes, refetchQuotes } = renderWithBuyForm(useBuyFormQuote);
        requestQuotes('100');
        await waitFor(() => expect(result.current.hasNoOffer).toBe(true));
        fetchBuyQuotes.mockReturnValue(new Promise(() => {}));

        refetchQuotes();

        await waitFor(() => expect(result.current.isLoading).toBe(true));
        expect(result.current).toMatchObject({ isQuotePending: false, hasNoOffer: true });

        requestQuotes('200');

        expect(result.current).toMatchObject({ isQuotePending: true, hasNoOffer: false });
    });

    it('has no offer only without an amount error', async () => {
        fetchBuyQuotes.mockResolvedValue([]);
        const { result, requestQuotes, dispatch } = renderWithBuyForm(useBuyFormQuote);

        requestQuotes('1');
        await waitFor(() => expect(result.current.hasNoOffer).toBe(true));

        jest.mocked(selectBuyFormAmountError).mockReturnValue({ type: 'minFiat', amount: '7' });
        dispatch(buyFormActions.amountLimitsChanged({ currency: 'usd', minFiat: '7' }));

        expect(result.current.hasNoOffer).toBe(false);
    });
});
