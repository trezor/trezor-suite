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

import { useBuyFormQuote } from './useBuyFormQuote';
import {
    mockBuyCatalog,
    mockBuyInfoCatalog,
    mockBuyRequest,
    mockRawBuyQuote,
    mockTradingQueryClient,
} from '../../../mocks';
import { buyFormActions } from '../../forms/buy/buyFormSlice';
import { type TradingFormsState, tradingFormsReducer } from '../../forms/tradingFormsReducer';
import {
    type TradingState,
    initialState as tradingInitialState,
} from '../../reducers/tradingCommonReducer';
import { tradeApi } from '../../tradeApi';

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

    it('is loading while the request of a new amount waits for the connection', async () => {
        const { result, requestQuotes } = renderWithBuyForm(useBuyFormQuote);
        requestQuotes('100');
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        fetchBuyQuotes.mockResolvedValue([mockRawBuyQuote({ exchange: 'provider2' })]);

        setOnline(false);
        requestQuotes('200');
        expect(fetchBuyQuotes).toHaveBeenCalledTimes(1);
        expect(result.current.quote?.provider.id).toBe('provider1');
        expect(result.current.isLoading).toBe(true);

        setOnline(true);
        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.quote?.provider.id).toBe('provider2');
    });

    it('has no offer when the request returns no quotes', async () => {
        fetchBuyQuotes.mockResolvedValue([]);
        const { result, requestQuotes } = renderWithBuyForm(useBuyFormQuote);

        requestQuotes('100');
        expect(result.current.hasNoOffer).toBe(false);

        await waitFor(() => expect(result.current.hasNoOffer).toBe(true));
    });
});
