import { type Middleware, type UnknownAction, configureStore } from '@reduxjs/toolkit';
import { type CryptoId } from 'invity-api';

import {
    fiatRatesInitialState,
    initialWalletSettingsState,
    setBitcoinAmountUnits,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type SellFormSelectorState } from './sellFormSelectors';
import { sellFormActions } from './sellFormSlice';
import { prepareSellQuotesListenerMiddleware } from './sellQuotesListener';
import { mockSellCatalog } from '../../../mocks';
import { mockTradingQueryClient } from '../../../mocks/mockTradingQueryClient';
import { initialState as tradingInitialState } from '../../reducers/tradingCommonReducer';
import {
    selectTradingFormAccount,
    selectTradingFormCryptoId,
} from '../../selectors/tradingSelectors';
import { tradingFormsReducer } from '../tradingFormsReducer';

jest.mock('../../selectors/tradingSelectors', () => ({
    ...jest.requireActual('../../selectors/tradingSelectors'),
    selectTradingFormAccount: jest.fn(),
    selectTradingFormCryptoId: jest.fn(),
}));

const account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    balance: '100000000',
    availableBalance: '100000000',
});

const walletState = {
    trading: tradingInitialState,
    settings: initialWalletSettingsState,
    fiat: fiatRatesInitialState,
};

const createStore = () => {
    const queryClient = mockTradingQueryClient({ sellCatalog: mockSellCatalog() });
    const quotesListenerMiddleware: Middleware =
        prepareSellQuotesListenerMiddleware<SellFormSelectorState>(() => ({
            services: { queryClient },
        }));

    return configureStore({
        reducer: {
            tradingForms: tradingFormsReducer,
            wallet: (state: typeof walletState = walletState, action: UnknownAction) =>
                setBitcoinAmountUnits.match(action)
                    ? {
                          ...state,
                          settings: { ...state.settings, bitcoinAmountUnit: action.payload },
                      }
                    : state,
        },
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({ serializableCheck: false, immutableCheck: false }).prepend(
                quotesListenerMiddleware,
            ),
    });
};

type TestStore = ReturnType<typeof createStore>;

const getDebouncedRequest = (store: TestStore) =>
    store.getState().tradingForms.sell.debouncedQuotesRequest;

const isDebouncing = (store: TestStore) => store.getState().tradingForms.sell.isDebouncingQuotes;

const mockFormAccount = (formAccount: Account | undefined) => {
    jest.mocked(selectTradingFormAccount).mockReturnValue(formAccount);
    jest.mocked(selectTradingFormCryptoId).mockReturnValue(
        formAccount ? ('bitcoin' as CryptoId) : undefined,
    );
};

beforeEach(() => {
    jest.useFakeTimers();
    mockFormAccount(account);
});

afterEach(() => {
    jest.useRealTimers();
    jest.resetAllMocks();
});

it('truncates fractional sats and immediately requests the truncated amount on unit change', () => {
    const store = createStore();

    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '0.010000009', amountInput: 'crypto' }));
    store.dispatch(setBitcoinAmountUnits(PROTO.AmountUnit.SATOSHI));

    expect(store.getState().tradingForms.sell.amount).toBe('1000000');
    expect(getDebouncedRequest(store)?.request.cryptoStringAmount).toBe('0.01');
});

it('requests quotes of the typed amount for the account after the debounce', async () => {
    const store = createStore();

    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }));
    expect(isDebouncing(store)).toBe(true);
    expect(getDebouncedRequest(store)).toBeUndefined();

    await jest.advanceTimersByTimeAsync(300);

    expect(isDebouncing(store)).toBe(false);
    expect(getDebouncedRequest(store)).toEqual({
        accountKey: account.key,
        request: expect.objectContaining({
            amountInCrypto: true,
            cryptoStringAmount: '0.01',
            cryptoCurrency: 'bitcoin',
            country: 'CZ',
        }),
    });
});

it('debounces from the first typed amount until the last one is requested', async () => {
    const store = createStore();

    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '0.1', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(200);
    store.dispatch(sellFormActions.amountChanged({ amount: '0.12', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(299);
    expect(isDebouncing(store)).toBe(true);
    expect(getDebouncedRequest(store)).toBeUndefined();

    await jest.advanceTimersByTimeAsync(1);
    expect(getDebouncedRequest(store)?.request).toMatchObject({ cryptoStringAmount: '0.12' });
});

it.each([
    { name: 'the country', action: sellFormActions.countryChanged({ country: 'DE' }) },
    {
        name: 'the fiat currency',
        action: sellFormActions.fiatCurrencyChanged({ fiatCurrency: 'eur' }),
    },
])('requests the typed amount right away when $name changes', async ({ action }) => {
    const store = createStore();

    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(300);
    const firstRequest = getDebouncedRequest(store)?.request;

    store.dispatch(sellFormActions.amountChanged({ amount: '0.02', amountInput: 'crypto' }));
    store.dispatch(action);

    expect(isDebouncing(store)).toBe(false);
    expect(getDebouncedRequest(store)?.request).not.toEqual(firstRequest);
    expect(getDebouncedRequest(store)?.request).toMatchObject({ cryptoStringAmount: '0.02' });
});

it('keeps the request when only the offer choice changes', async () => {
    const store = createStore();

    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(300);
    const request = getDebouncedRequest(store);

    store.dispatch(sellFormActions.paymentMethodChanged({ paymentMethod: 'creditCard' }));
    store.dispatch(sellFormActions.providerChanged({ provider: 'provider1' }));

    expect(getDebouncedRequest(store)).toBe(request);
});

it.each([
    {
        name: 'the amount is cleared',
        action: sellFormActions.amountChanged({ amount: '', amountInput: 'crypto' }),
    },
    {
        name: 'the amount exceeds the balance',
        action: sellFormActions.amountChanged({ amount: '1.5', amountInput: 'crypto' }),
    },
    { name: 'the form closes', action: sellFormActions.closed() },
])('drops the request and the running debounce when $name', async ({ action }) => {
    const store = createStore();

    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(300);
    store.dispatch(sellFormActions.amountChanged({ amount: '0.02', amountInput: 'crypto' }));
    store.dispatch(action);
    await jest.advanceTimersByTimeAsync(300);

    expect(isDebouncing(store)).toBe(false);
    expect(getDebouncedRequest(store)).toBeUndefined();
});

it('requests nothing for a closed form or without an account', async () => {
    const closedStore = createStore();
    closedStore.dispatch(sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(300);
    expect(getDebouncedRequest(closedStore)).toBeUndefined();

    mockFormAccount(undefined);
    const store = createStore();
    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(300);
    expect(getDebouncedRequest(store)).toBeUndefined();
});
