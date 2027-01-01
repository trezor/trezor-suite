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

import { type BuyQuote } from './buyQuote';
import { useBuyProviderQuotes } from './useBuyProviderQuotes';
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

const renderProviderQuotes = () => {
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
    const { result } = renderHookWithStoreProvider(useBuyProviderQuotes, {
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
        requestQuotes: () =>
            dispatch(
                buyFormActions.quotesRequestDebounced({
                    request: mockBuyRequest,
                    receiveAccountKey: undefined,
                }),
            ),
    };
};

const getOffers = (quotes: BuyQuote[]) =>
    quotes.map(({ paymentMethod, provider }) => [paymentMethod.id, provider.id]);

beforeEach(() => {
    jest.spyOn(tradeApi, 'setApiKey').mockImplementation(() => {});
    jest.spyOn(tradeApi, 'fetchBuyQuotes').mockResolvedValue([
        mockRawBuyQuote({ rate: 1 }),
        mockRawBuyQuote({ rate: 2, exchange: 'provider2' }),
        mockRawBuyQuote({ rate: 3, exchange: 'provider2', paymentMethod: 'bankTransfer' }),
    ]);
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe('useBuyProviderQuotes', () => {
    it('offers every provider of the payment method the form offers', async () => {
        const { result, requestQuotes, dispatch } = renderProviderQuotes();
        expect(result.current).toEqual([]);

        requestQuotes();
        await waitFor(() =>
            expect(getOffers(result.current)).toEqual([
                ['creditCard', 'provider1'],
                ['creditCard', 'provider2'],
            ]),
        );

        dispatch(buyFormActions.paymentMethodChanged({ paymentMethod: 'bankTransfer' }));

        expect(getOffers(result.current)).toEqual([['bankTransfer', 'provider2']]);
    });
});
