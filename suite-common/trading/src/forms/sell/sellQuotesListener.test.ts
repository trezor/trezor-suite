import { type Middleware, type UnknownAction, configureStore } from '@reduxjs/toolkit';
import { type CryptoId } from 'invity-api';

import {
    fiatRatesInitialState,
    initialWalletSettingsState,
    setBitcoinAmountUnits,
    updateFiatRatesThunk,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { PROTO } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type SellFormSelectorState } from './sellFormSelectors';
import { sellFormActions } from './sellFormSlice';
import { prepareSellQuotesListenerMiddleware } from './sellQuotesListener';
import { mockSellCatalog } from '../../../mocks';
import { mockTradingQueryClient } from '../../../mocks/mockTradingQueryClient';
import { tradingSellActions, tradingSellReducer } from '../../reducers/sellReducer';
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

const otherAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('otherDescriptor'),
    balance: '100000000',
    availableBalance: '100000000',
});

const bitcoinRateKey = getFiatRateKey(asNetworkSymbol('btc'), 'usd');

const getFiatState = (rate: number) => ({
    ...fiatRatesInitialState,
    current: {
        [bitcoinRateKey]: { rate, usdRate: rate, isLoading: false, error: null },
    },
});

const walletState = {
    trading: tradingInitialState,
    settings: initialWalletSettingsState,
    fiat: getFiatState(100_000),
};

type WalletState = typeof walletState;

const walletReducer = (state: WalletState = walletState, action: UnknownAction): WalletState => {
    if (setBitcoinAmountUnits.match(action)) {
        return { ...state, settings: { ...state.settings, bitcoinAmountUnit: action.payload } };
    }

    if (updateFiatRatesThunk.fulfilled.match(action)) {
        return { ...state, fiat: getFiatState(200_000) };
    }

    if (tradingSellActions.setTradingAccountKey.match(action)) {
        return {
            ...state,
            trading: { ...state.trading, sell: tradingSellReducer(state.trading.sell, action) },
        };
    }

    return state;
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
            wallet: walletReducer,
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

it('debounces quotes of the base currency amount after a fiat rate update', async () => {
    const store = createStore();

    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '1000', amountInput: 'base-currency' }));
    await jest.advanceTimersByTimeAsync(300);
    expect(getDebouncedRequest(store)?.request).toMatchObject({ cryptoStringAmount: '0.01' });

    store.dispatch({ type: updateFiatRatesThunk.fulfilled.type });
    await jest.advanceTimersByTimeAsync(299);
    expect(isDebouncing(store)).toBe(true);
    expect(getDebouncedRequest(store)?.request).toMatchObject({ cryptoStringAmount: '0.01' });

    await jest.advanceTimersByTimeAsync(1);
    expect(isDebouncing(store)).toBe(false);
    expect(getDebouncedRequest(store)?.request).toMatchObject({ cryptoStringAmount: '0.005' });
});

it('requests quotes for the new account right away when the account changes', async () => {
    jest.mocked(selectTradingFormAccount).mockImplementation(state =>
        state.wallet.trading.sell.tradingAccountKey === otherAccount.key ? otherAccount : account,
    );
    const store = createStore();

    store.dispatch(sellFormActions.opened());
    store.dispatch(sellFormActions.amountChanged({ amount: '0.01', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(300);
    expect(getDebouncedRequest(store)?.accountKey).toBe(account.key);

    store.dispatch(tradingSellActions.setTradingAccountKey(otherAccount.key));

    expect(isDebouncing(store)).toBe(false);
    expect(getDebouncedRequest(store)).toMatchObject({
        accountKey: otherAccount.key,
        request: { cryptoStringAmount: '0.01' },
    });
});
