import { type Middleware, type UnknownAction, configureStore } from '@reduxjs/toolkit';

import { updateFiatRatesThunk } from '@suite-common/wallet-core';

import { type BuyFormRootState, buyFormActions } from './buyFormSlice';
import { buyQuotesListenerMiddleware } from './buyQuotesListener';
import { buyThunks } from '../../thunks/buy';
import { tradingFormsReducer } from '../tradingFormsReducer';

type ListenerTestState = BuyFormRootState & { rate: number };

jest.mock('./buyFormSelectors', () => {
    const selectBuyFormIsOpen = (state: ListenerTestState) => state.tradingForms.buy.isOpen;
    const selectBuyFormQuotesRequestKey = (state: ListenerTestState) =>
        selectBuyFormIsOpen(state) && state.tradingForms.buy.amount
            ? `${state.tradingForms.buy.amount}|${state.rate}`
            : undefined;

    return {
        selectBuyFormIsOpen,
        selectBuyFormQuotesRequestKey,
        selectBuyFormQuotesRequest: (state: ListenerTestState) =>
            selectBuyFormQuotesRequestKey(state)
                ? { amount: state.tradingForms.buy.amount }
                : undefined,
    };
});

jest.mock('../../selectors/tradingSelectors', () => ({
    selectTradingQuoteRefetchingState: () => ({ status: 'idle' }),
}));

jest.mock('../../thunks/buy', () => ({
    buyThunks: {
        handleRequestThunk: jest.fn(
            () => () => Object.assign(Promise.resolve(), { abort: jest.fn() }),
        ),
    },
}));

const quotesListenerMiddleware: Middleware = buyQuotesListenerMiddleware.middleware;

const createStore = () =>
    configureStore({
        reducer: {
            tradingForms: tradingFormsReducer,
            rate: (rate: number = 1, action: UnknownAction) =>
                updateFiatRatesThunk.fulfilled.match(action) ? rate + 1 : rate,
        },
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({ serializableCheck: false }).prepend(quotesListenerMiddleware),
    });

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
});

it('fetches quotes with the request of the open form', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(1);
    expect(buyThunks.handleRequestThunk).toHaveBeenCalledWith({ amount: '100' });
    expect(store.getState().tradingForms.buy.isFetchingQuotes).toBe(false);
});

it('does not fetch quotes for a closed form', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(buyThunks.handleRequestThunk).not.toHaveBeenCalled();
});

it('debounces quotes after a fiat rate update', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'baseCurrency' }));
    await jest.advanceTimersByTimeAsync(300);
    store.dispatch({ type: updateFiatRatesThunk.fulfilled.type });
    store.dispatch({ type: updateFiatRatesThunk.fulfilled.type });
    await jest.advanceTimersByTimeAsync(299);

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(1);

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(2);
});

it('fetches quotes right away when the form opens', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    store.dispatch(buyFormActions.opened());
    await jest.advanceTimersByTimeAsync(0);

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(1);
});
