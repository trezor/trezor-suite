import { type Middleware, type UnknownAction, configureStore } from '@reduxjs/toolkit';

import { getNetwork } from '@suite-common/wallet-config';
import { updateFiatRatesThunk } from '@suite-common/wallet-core';

import { getCachedBuyFormAsset } from './buyFormCatalogs';
import { type BuyFormBuyInfo } from './buyFormSelectors';
import { type BuyFormRootState, buyFormActions } from './buyFormSlice';
import { prepareBuyQuotesListenerMiddleware } from './buyQuotesListener';
import { mockTradingQueryClient } from '../../../mocks/mockTradingQueryClient';
import { type TradingBuyCatalog } from '../../queries/catalogs/useTradingBuyCatalogQuery';
import { buyThunks } from '../../thunks/buy';
import { type TradingAssetOption } from '../../types';
import { tradingFormsReducer } from '../tradingFormsReducer';

type ListenerTestState = BuyFormRootState & { rate: number };

jest.mock('./buyFormSelectors', () => {
    const selectBuyFormIsOpen = (state: ListenerTestState) => state.tradingForms.buy.isOpen;
    const selectBuyFormQuotesDraft = (
        state: ListenerTestState,
        buyInfo: BuyFormBuyInfo | undefined,
    ) =>
        selectBuyFormIsOpen(state) && state.tradingForms.buy.amount
            ? { amount: state.tradingForms.buy.amount, country: buyInfo?.country }
            : undefined;

    return {
        selectBuyFormIsOpen,
        selectBuyFormQuotesDraft,
        selectBuyFormQuotesRequestKey: (
            state: ListenerTestState,
            buyInfo: BuyFormBuyInfo | undefined,
        ) => `${JSON.stringify(selectBuyFormQuotesDraft(state, buyInfo))}|${state.rate}`,
    };
});

jest.mock('./buyFormCatalogs', () => ({
    ...jest.requireActual('./buyFormCatalogs'),
    getCachedBuyFormAsset: jest.fn(),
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

const asset = { id: 'bitcoin', networkSymbol: 'btc' } as TradingAssetOption;

const createStore = (queryClient = mockTradingQueryClient()) => {
    const quotesListenerMiddleware: Middleware = prepareBuyQuotesListenerMiddleware(() => ({
        services: { queryClient },
    }));

    return configureStore({
        reducer: {
            tradingForms: tradingFormsReducer,
            rate: (rate: number = 1, action: UnknownAction) =>
                updateFiatRatesThunk.fulfilled.match(action) ? rate + 1 : rate,
        },
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({ serializableCheck: false }).prepend(quotesListenerMiddleware),
    });
};

beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(getCachedBuyFormAsset).mockReturnValue(asset);
});

afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
});

it('fetches quotes with the draft of the open form and its asset', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(1);
    expect(buyThunks.handleRequestThunk).toHaveBeenCalledWith({
        formValues: { amount: '100', country: undefined, cryptoSelect: asset },
        network: getNetwork('btc'),
        shouldSendInSats: false,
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

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledWith(
        expect.objectContaining({
            formValues: expect.objectContaining({ country: buyCatalog.buyInfo.country }),
        }),
    );
});

it('does not fetch quotes without the asset in the query cache', async () => {
    jest.mocked(getCachedBuyFormAsset).mockReturnValue(undefined);
    const store = createStore();

    store.dispatch(buyFormActions.opened());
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
