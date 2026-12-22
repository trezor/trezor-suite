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
    type FiatRatesRootState,
    type WalletSettingsRootState,
    fiatRatesInitialState,
    initialWalletSettingsState,
} from '@suite-common/wallet-core';
import { type Account, asTimestamp } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { useBuyFormAmount, useBuyFormBaseCurrencyAmount } from './useBuyFormAmount';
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

type TestState = WalletSettingsRootState &
    FiatRatesRootState & {
        tradingForms: TradingFormsState;
        wallet: { trading: TradingState; accounts: Account[] };
    };

const bitcoin = asNetworkSymbol('btc');
const settings = initialWalletSettingsState;
const fiat: TestState['wallet']['fiat'] = {
    ...fiatRatesInitialState,
    current: {
        [getFiatRateKey(bitcoin, 'usd')]: {
            rate: 100_000,
            usdRate: 100_000,
            lastTickerTimestamp: asTimestamp(0),
            lastSuccessfulFetchTimestamp: asTimestamp(0),
            isLoading: false,
            error: null,
            ticker: { symbol: bitcoin },
        },
    },
};

const renderAmounts = () => {
    const queryClient = mockTradingQueryClient({
        infoCatalog: mockBuyInfoCatalog,
        buyCatalog: mockBuyCatalog('provider1'),
    });
    const { services } = createTestCompositionRoot<WithServices<QueryClientDep>, TestState>({
        reducer: combineReducers({
            tradingForms: tradingFormsReducer,
            wallet: combineReducers({
                trading: (trading: TradingState = tradingInitialState) => trading,
                accounts: (accounts: Account[] = []) => accounts,
                settings: (state: typeof settings = settings) => state,
                fiat: (state: typeof fiat = fiat) => state,
            }),
        }),
        services: () => ({ queryClient }),
    });
    const { dispatch } = services.store;
    dispatch(
        buyFormActions.assetChanged({
            cryptoId: mockBuyRequest.receiveCurrency,
            cryptoDecimals: 8,
        }),
    );
    const { result } = renderHookWithStoreProvider(
        () => ({
            fiat: useBuyFormAmount('fiat'),
            crypto: useBuyFormAmount('crypto'),
            baseCurrency: useBuyFormBaseCurrencyAmount(),
        }),
        {
            services,
            wrapper: ({ children }: PropsWithChildren) => (
                <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
            ),
        },
    );

    return {
        result,
        typeFiatAmount: (amount: string) =>
            act(() => {
                dispatch(buyFormActions.amountChanged({ amount, amountInput: 'fiat' }));
                dispatch(buyFormActions.quotesDebounceStarted());
            }),
        requestQuotes: () =>
            act(() => {
                dispatch(
                    buyFormActions.quotesRequestDebounced({
                        request: mockBuyRequest,
                        receiveAccountKey: undefined,
                    }),
                );
            }),
    };
};

beforeEach(() => {
    jest.spyOn(tradeApi, 'setApiKey').mockImplementation(() => {});
    jest.spyOn(tradeApi, 'fetchBuyQuotes').mockResolvedValue([
        mockRawBuyQuote({ receiveStringAmount: '0.001' }),
    ]);
});

afterEach(() => {
    jest.restoreAllMocks();
});

it('loads only the amounts that come from the quote', async () => {
    const { result, typeFiatAmount, requestQuotes } = renderAmounts();

    typeFiatAmount('100');
    requestQuotes();
    await waitFor(() =>
        expect(result.current).toEqual({
            fiat: { value: '100', isLoading: false },
            crypto: { value: '0.001', isLoading: false },
            baseCurrency: { value: '100', isLoading: false },
        }),
    );

    typeFiatAmount('200');

    expect(result.current).toEqual({
        fiat: { value: '200', isLoading: false },
        crypto: { value: '0.001', isLoading: true },
        baseCurrency: { value: '100', isLoading: true },
    });
});

it('loads no amount while the form has none', () => {
    const { result, typeFiatAmount } = renderAmounts();

    typeFiatAmount('');

    expect(result.current).toMatchObject({
        fiat: { isLoading: false },
        crypto: { isLoading: false },
        baseCurrency: { isLoading: false },
    });
});
