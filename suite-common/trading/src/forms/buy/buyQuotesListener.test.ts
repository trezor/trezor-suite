import { type Middleware, configureStore } from '@reduxjs/toolkit';

import { type BuyFormBuyInfo } from './buyFormSelectors';
import { type BuyFormRootState, buyFormActions } from './buyFormSlice';
import { prepareBuyQuotesListenerMiddleware } from './buyQuotesListener';
import { mockTradingQueryClient } from '../../../mocks/mockTradingQueryClient';
import { type TradingBuyCatalog } from '../../queries/catalogs/useTradingBuyCatalogQuery';
import { buyThunks } from '../../thunks/buy';
import { tradingFormsReducer } from '../tradingFormsReducer';

jest.mock('./buyFormSelectors', () => {
    const selectBuyFormIsOpen = (state: BuyFormRootState) => state.tradingForms.buy.isOpen;
    const selectBuyFormQuotesRequest = (
        state: BuyFormRootState,
        _asset: unknown,
        buyInfo: BuyFormBuyInfo | undefined,
    ) =>
        selectBuyFormIsOpen(state) && state.tradingForms.buy.amount
            ? { amount: state.tradingForms.buy.amount, country: buyInfo?.country }
            : undefined;

    return {
        selectBuyFormIsOpen,
        selectBuyFormQuotesRequest,
        selectBuyFormQuotesRequestKey: (
            state: BuyFormRootState,
            asset: unknown,
            buyInfo: BuyFormBuyInfo | undefined,
        ) => JSON.stringify(selectBuyFormQuotesRequest(state, asset, buyInfo)),
    };
});

jest.mock('./buyFormCatalogs', () => ({
    ...jest.requireActual('./buyFormCatalogs'),
    getCachedBuyFormAsset: () => undefined,
}));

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

const buyCatalog: TradingBuyCatalog = {
    buyInfo: { country: 'CZ', providers: [], defaultAmountsOfFiatCurrencies: new Map() },
    providerInfos: {},
    supportedCryptoCurrencies: new Set(),
    supportedFiatCurrencies: new Set(),
};

const createStore = (queryClient = mockTradingQueryClient()) => {
    const quotesListenerMiddleware: Middleware = prepareBuyQuotesListenerMiddleware(() => ({
        services: { queryClient },
    }));

    return configureStore({
        reducer: { tradingForms: tradingFormsReducer },
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({ serializableCheck: false }).prepend(quotesListenerMiddleware),
    });
};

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
    expect(buyThunks.handleRequestThunk).toHaveBeenCalledWith({
        amount: '100',
        country: undefined,
    });
    expect(store.getState().tradingForms.buy.isFetchingQuotes).toBe(false);
});

it('does not fetch quotes for a closed form', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(buyThunks.handleRequestThunk).not.toHaveBeenCalled();
});

it('fetches quotes with the buy catalog in the query cache', async () => {
    const store = createStore(mockTradingQueryClient({ buyCatalog }));

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledWith({
        amount: '100',
        country: buyCatalog.buyInfo.country,
    });
});
