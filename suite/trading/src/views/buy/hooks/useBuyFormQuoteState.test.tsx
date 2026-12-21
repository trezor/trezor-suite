import { type PropsWithChildren } from 'react';

import { combineReducers } from '@reduxjs/toolkit';

import { type QueryClientDep, QueryClientProvider } from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import {
    type TradingFormsState,
    type TradingState,
    buyFormActions,
    tradeApi,
    tradingFormsReducer,
    initialState as tradingInitialState,
} from '@suite-common/trading';
import {
    mockBuyCatalog,
    mockBuyInfoCatalog,
    mockBuyRequest,
    mockRawBuyQuote,
    mockTradingQueryClient,
} from '@suite-common/trading/mocks';
import { type Account } from '@suite-common/wallet-types';
import { type WithServices } from '@trezor/redux-utils';

import { useBuyFormQuoteState } from './useBuyFormQuoteState';

jest.mock('../state/buyFormReceiveSelectors', () => ({
    selectBuyFormReceiveAddress: () => 'receive-address',
}));

type TestState = {
    tradingForms: TradingFormsState;
    wallet: { trading: TradingState; accounts: Account[] };
};

const renderQuoteState = () => {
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
    const { result } = renderHookWithStoreProvider(useBuyFormQuoteState, {
        services,
        wrapper: ({ children }: PropsWithChildren) => (
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
    });

    return {
        result,
        startDebounce: () =>
            act(() => {
                services.store.dispatch(buyFormActions.quotesDebounceStarted());
            }),
        requestQuotes: (fiatStringAmount: string) =>
            act(() => {
                services.store.dispatch(
                    buyFormActions.quotesRequestDebounced({
                        request: { ...mockBuyRequest, fiatStringAmount },
                        receiveAccountKey: undefined,
                    }),
                );
            }),
    };
};

const setOnline = (isOnline: boolean) =>
    act(() => {
        window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'));
    });

describe('useBuyFormQuoteState', () => {
    let fetchBuyQuotes: jest.SpyInstance;

    beforeEach(() => {
        jest.spyOn(tradeApi, 'setApiKey').mockImplementation(() => {});
        fetchBuyQuotes = jest
            .spyOn(tradeApi, 'fetchBuyQuotes')
            .mockResolvedValue([mockRawBuyQuote()]);
    });

    afterEach(() => {
        setOnline(true);
        jest.restoreAllMocks();
    });

    it('is loading from the start of the debounce until the quote arrives', async () => {
        const { result, startDebounce, requestQuotes } = renderQuoteState();
        expect(result.current).toMatchObject({ isLoading: false, hasNoOffer: false });

        startDebounce();
        expect(result.current.isLoading).toBe(true);
        requestQuotes('100');
        expect(result.current.isLoading).toBe(true);

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.quote?.provider.id).toBe('provider1');
        expect(result.current.hasNoOffer).toBe(false);
    });

    it('is loading while the request of a new amount waits for the connection', async () => {
        const { result, requestQuotes } = renderQuoteState();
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
        const { result, requestQuotes } = renderQuoteState();

        requestQuotes('100');
        expect(result.current.hasNoOffer).toBe(false);

        await waitFor(() => expect(result.current.hasNoOffer).toBe(true));
    });
});
