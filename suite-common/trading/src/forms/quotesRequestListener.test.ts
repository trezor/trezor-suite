import { type PayloadAction, createListenerMiddleware, createSlice } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { setBitcoinAmountUnits } from '@suite-common/wallet-core';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { startQuotesRequestListening } from './quotesRequestListener';
import { type CryptoInputUnit, convertCryptoInputUnit } from '../utils/cryptoInputUtils';

type FormState = {
    amount: string;
    country: string;
    receiver: string | undefined;
    isAmountInSats: boolean;
    debouncedRequest: string | undefined;
    isDebouncing: boolean;
};

const initialState: FormState = {
    amount: '',
    country: 'CZ',
    receiver: undefined,
    isAmountInSats: false,
    debouncedRequest: undefined,
    isDebouncing: false,
};

const formSlice = createSlice({
    name: 'form',
    initialState,
    reducers: {
        amountChanged(state, { payload }: PayloadAction<string>) {
            state.amount = payload;
        },
        countryChanged(state, { payload }: PayloadAction<string>) {
            state.country = payload;
        },
        receiverChanged(state, { payload }: PayloadAction<string>) {
            state.receiver = payload;
        },
        cryptoAmountUnitChanged(state, { payload }: PayloadAction<CryptoInputUnit>) {
            state.amount = convertCryptoInputUnit(state.amount, payload);
        },
        quotesDebounceStarted(state) {
            state.isDebouncing = true;
        },
        quotesRequestDebounced(state, { payload }: PayloadAction<string | undefined>) {
            state.debouncedRequest = payload;
            state.isDebouncing = false;
        },
    },
    extraReducers: builder => {
        builder.addCase(setBitcoinAmountUnits, (state, { payload }) => {
            state.isAmountInSats = payload === PROTO.AmountUnit.SATOSHI;
        });
    },
});

const formActions = formSlice.actions;

type TestState = { form: FormState };

const selectRequestKey = ({ form }: TestState) =>
    form.amount ? `${form.amount}|${form.country}` : undefined;

const getRequest = (state: TestState) => {
    const key = selectRequestKey(state);

    return key && state.form.receiver ? `${key}|${state.form.receiver}` : key;
};

const createStore = () => {
    const listenerMiddleware = createListenerMiddleware<TestState>();

    startQuotesRequestListening(listenerMiddleware, {
        selectRequestKey,
        getRequest,
        selectIsAmountInSats: state => state.form.isAmountInSats,
        selectNetworkSymbol: () => asNetworkSymbol('btc'),
        isDebouncedChange: formActions.amountChanged.match,
        actions: formActions,
    });

    return createTestCompositionRoot<void, TestState>({
        reducer: { form: formSlice.reducer },
        middleware: [listenerMiddleware.middleware],
    }).services.store;
};

type TestStore = ReturnType<typeof createStore>;

const getForm = (store: TestStore) => store.getState().form;

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    jest.useRealTimers();
});

it('debounces from the first typed amount until the last one is requested', async () => {
    const store = createStore();

    store.dispatch(formActions.amountChanged('1'));
    await jest.advanceTimersByTimeAsync(200);
    store.dispatch(formActions.amountChanged('10'));
    await jest.advanceTimersByTimeAsync(299);
    expect(getForm(store)).toMatchObject({ isDebouncing: true, debouncedRequest: undefined });

    await jest.advanceTimersByTimeAsync(1);
    expect(getForm(store)).toMatchObject({ isDebouncing: false, debouncedRequest: '10|CZ' });
});

it('requests the state at the end of the debounce, not at its start', async () => {
    const store = createStore();

    store.dispatch(formActions.amountChanged('100'));
    store.dispatch(formActions.receiverChanged('account-2'));
    await jest.advanceTimersByTimeAsync(300);

    expect(getForm(store).debouncedRequest).toBe('100|CZ|account-2');
});

it('requests the typed amount right away when another input changes during the debounce', () => {
    const store = createStore();

    store.dispatch(formActions.amountChanged('100'));
    store.dispatch(formActions.countryChanged('DE'));

    expect(getForm(store)).toMatchObject({ isDebouncing: false, debouncedRequest: '100|DE' });
});

it('drops the request and the running debounce when the request is gone', async () => {
    const store = createStore();

    store.dispatch(formActions.amountChanged('100'));
    await jest.advanceTimersByTimeAsync(300);
    store.dispatch(formActions.amountChanged('1000'));
    store.dispatch(formActions.amountChanged(''));
    await jest.advanceTimersByTimeAsync(300);

    expect(getForm(store)).toMatchObject({ isDebouncing: false, debouncedRequest: undefined });
});

it('converts the amount and requests it right away when the bitcoin unit changes', async () => {
    const store = createStore();

    store.dispatch(formActions.amountChanged('0.0015'));
    await jest.advanceTimersByTimeAsync(300);
    store.dispatch(setBitcoinAmountUnits(PROTO.AmountUnit.SATOSHI));

    expect(getForm(store)).toMatchObject({ amount: '150000', debouncedRequest: '150000|CZ' });
});

it('keeps the amount when the bitcoin unit is set to the one already selected', () => {
    const store = createStore();

    store.dispatch(formActions.amountChanged('0.0015'));
    store.dispatch(setBitcoinAmountUnits(PROTO.AmountUnit.BITCOIN));

    expect(getForm(store).amount).toBe('0.0015');
});
