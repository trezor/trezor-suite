import { type Middleware, configureStore } from '@reduxjs/toolkit';

import { type BuyFormRootState, buyFormActions } from './buyFormSlice';
import { buyQuotesListenerMiddleware } from './buyQuotesListener';
import { buyThunks } from '../../thunks/buy';
import { tradingFormsReducer } from '../tradingFormsReducer';

jest.mock('./buyFormSelectors', () => {
    const selectBuyFormIsOpen = (state: BuyFormRootState) => state.tradingForms.buy.isOpen;
    const selectBuyFormQuotesRequestKey = (state: BuyFormRootState) =>
        selectBuyFormIsOpen(state) && state.tradingForms.buy.amount
            ? state.tradingForms.buy.amount
            : undefined;

    return {
        selectBuyFormIsOpen,
        selectBuyFormQuotesRequestKey,
        selectBuyFormQuotesRequest: (state: BuyFormRootState) =>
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
        reducer: { tradingForms: tradingFormsReducer },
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
