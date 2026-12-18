import { type Middleware, type UnknownAction, configureStore } from '@reduxjs/toolkit';

import { setBitcoinAmountUnits, updateFiatRatesThunk } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getCachedBuyFormAsset } from './buyFormCatalogs';
import {
    type BuyFormBuyInfo,
    type BuyFormSelectorState,
    type SelectBuyFormQuotesRequestParams,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import { prepareBuyQuotesListenerMiddleware } from './buyQuotesListener';
import { mockTradingQueryClient } from '../../../mocks/mockTradingQueryClient';
import { TRADE_API_RELOAD_QUOTES_AFTER_SECONDS } from '../../constants';
import {
    type BuyCatalog,
    getBuyCatalogQueryOptions,
} from '../../queries/catalogs/useBuyCatalogQuery';
import {
    type QuoteRefetchingState,
    initialState as tradingInitialState,
} from '../../reducers/tradingCommonReducer';
import { selectTradingQuoteRefetchingState } from '../../selectors/tradingSelectors';
import { buyThunks } from '../../thunks/buy';
import { tradingThunks } from '../../thunks/common';
import { type TradingAssetOption } from '../../types';
import { type QuotesReceivedPayload, quotesReceived } from '../tradingFormsActions';
import { tradingFormsReducer } from '../tradingFormsReducer';

type ListenerTestState = BuyFormSelectorState & { rate: number; areSatsSelected: boolean };

jest.mock('./buyFormSelectors', () => {
    const selectBuyFormIsOpen = (state: ListenerTestState) => state.tradingForms.buy.isOpen;
    const getRequestInputs = (
        state: ListenerTestState,
        buyInfo: BuyFormBuyInfo | undefined,
        receiveAddress: string | undefined,
    ) => {
        const { amount, amountInput } = state.tradingForms.buy;
        if (!selectBuyFormIsOpen(state) || !amount) {
            return undefined;
        }

        return {
            ...(amountInput === 'fiat'
                ? { fiatStringAmount: amount }
                : { cryptoStringAmount: amount }),
            country: buyInfo?.country,
            receiveAddress,
        };
    };

    return {
        selectBuyFormAmountInput: (state: ListenerTestState) => state.tradingForms.buy.amountInput,
        selectBuyFormIsAmountInSats: (state: ListenerTestState) => state.areSatsSelected,
        selectBuyFormIsOpen,
        selectBuyFormNetworkSymbol: () => 'btc',
        selectBuyFormQuotesRequest: (
            state: ListenerTestState,
            params: SelectBuyFormQuotesRequestParams,
        ) => {
            const inputs = getRequestInputs(state, params.buyInfo, params.receiveAddress);

            return inputs && { ...inputs, receiveCurrency: params.receiveCurrency };
        },
        selectBuyFormQuotesRequestKey: (
            state: ListenerTestState,
            buyInfo: BuyFormBuyInfo | undefined,
            receiveAddress: string | undefined,
        ) => `${JSON.stringify(getRequestInputs(state, buyInfo, receiveAddress))}|${state.rate}`,
    };
});

jest.mock('./buyFormCatalogs', () => ({
    ...jest.requireActual('./buyFormCatalogs'),
    getCachedBuyFormAsset: jest.fn(),
}));

jest.mock('../../selectors/tradingSelectors', () => ({
    selectTradingQuoteRefetchingState: jest.fn(),
}));

let mockQuotesResult: UnknownAction | undefined;

jest.mock('../../thunks/buy', () => ({
    buyThunks: {
        handleRequestThunk: Object.assign(
            jest.fn(
                () => () => Object.assign(Promise.resolve(mockQuotesResult), { abort: jest.fn() }),
            ),
            {
                fulfilled: jest
                    .requireActual('@reduxjs/toolkit')
                    .createAction('@test/handle-request/fulfilled'),
            },
        ),
    },
}));

jest.mock('../../thunks/common', () => ({
    tradingThunks: {
        setTradeApiKeyThunk: jest.fn(() => ({ type: '@test/set-trade-api-key' })),
    },
}));

const receiveAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const receiveAccountAddress = 'bc1qreceive';

const stoppedRefetching: QuoteRefetchingState = tradingInitialState.quoteRefetchingState;
const runningRefetching: QuoteRefetchingState = { ...stoppedRefetching, status: 'running' };

const buyCatalog: BuyCatalog = {
    buyInfo: { country: 'CZ', providers: [], defaultAmountsOfFiatCurrencies: new Map() },
    providerInfos: {},
    supportedCryptoCurrencies: new Set(),
    supportedFiatCurrencies: new Set(),
};

const asset = { id: 'bitcoin', networkSymbol: 'btc' } as TradingAssetOption;

const createStore = (queryClient = mockTradingQueryClient()) => {
    const quotesListenerMiddleware: Middleware =
        prepareBuyQuotesListenerMiddleware<ListenerTestState>(
            () => ({ services: { queryClient } }),
            {
                selectBuyFormReceiveAccount: state => {
                    const { receive } = state.tradingForms.buy;

                    return receive?.type === 'account' && receive.accountKey === receiveAccount.key
                        ? receiveAccount
                        : null;
                },
                selectBuyFormRequestReceiveAddress: state => {
                    const { receive } = state.tradingForms.buy;

                    if (receive?.type === 'external') {
                        return receive.address;
                    }

                    return receive?.type === 'account' ? receiveAccountAddress : undefined;
                },
            },
        );

    return configureStore({
        reducer: {
            tradingForms: tradingFormsReducer,
            rate: (rate: number = 1, action: UnknownAction) =>
                updateFiatRatesThunk.fulfilled.match(action) ? rate + 1 : rate,
            quotesReceived: (
                payload: QuotesReceivedPayload | null = null,
                action: UnknownAction,
            ) => (quotesReceived.match(action) ? action.payload : payload),
            areSatsSelected: (areSatsSelected: boolean = false, action: UnknownAction) =>
                setBitcoinAmountUnits.match(action)
                    ? action.payload === PROTO.AmountUnit.SATOSHI
                    : areSatsSelected,
        },
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({ serializableCheck: false }).prepend(quotesListenerMiddleware),
    });
};

beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(getCachedBuyFormAsset).mockReturnValue(asset);
    jest.mocked(selectTradingQuoteRefetchingState).mockReturnValue(stoppedRefetching);
});

afterEach(() => {
    mockQuotesResult = undefined;
    jest.useRealTimers();
    jest.clearAllMocks();
});

it('fetches quotes for the open form using the catalog asset ID', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(1);
    expect(buyThunks.handleRequestThunk).toHaveBeenCalledWith({
        fiatStringAmount: '100',
        country: undefined,
        receiveAddress: undefined,
        receiveCurrency: asset.id,
    });
    expect(store.getState().tradingForms.buy.isFetchingQuotes).toBe(false);
});

it('dispatches the received quotes with the amount input of the request', async () => {
    mockQuotesResult = { type: buyThunks.handleRequestThunk.fulfilled.type, payload: [{}, {}] };
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'base-currency' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(store.getState().quotesReceived).toEqual({
        type: 'buy',
        count: 2,
        input: 'base-currency',
    });
});

it('dispatches the refetched quotes with the amount input at the time of the refetch', async () => {
    mockQuotesResult = { type: buyThunks.handleRequestThunk.fulfilled.type, payload: [{}] };
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    jest.mocked(selectTradingQuoteRefetchingState).mockReturnValue(runningRefetching);
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(300);
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'base-currency' }));
    await jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);

    expect(store.getState().quotesReceived).toEqual({
        type: 'buy',
        count: 1,
        input: 'base-currency',
    });
});

it('does not dispatch received quotes for a failed request', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(store.getState().quotesReceived).toBeNull();
});

it('converts the form amount to sats and requests fresh quotes when the bitcoin unit changes', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '0.0015', amountInput: 'crypto' }));
    await jest.advanceTimersByTimeAsync(300);
    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(1);

    store.dispatch(setBitcoinAmountUnits(PROTO.AmountUnit.SATOSHI));
    await jest.advanceTimersByTimeAsync(300);

    expect(store.getState().tradingForms.buy.amount).toBe('150000');
    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(2);
});

it('keeps the amount when the bitcoin unit is set to the one already selected', () => {
    const store = createStore();

    store.dispatch(buyFormActions.amountChanged({ amount: '0.0015', amountInput: 'crypto' }));
    store.dispatch(setBitcoinAmountUnits(PROTO.AmountUnit.BITCOIN));

    expect(store.getState().tradingForms.buy.amount).toBe('0.0015');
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
            country: buyCatalog.buyInfo.country,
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
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'base-currency' }));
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

it('fetches quotes for a new receive address without waiting for the debounce', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);
    store.dispatch(buyFormActions.externalReceiveAddressChanged({ address: 'rReceiveAddress' }));
    await jest.advanceTimersByTimeAsync(0);

    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(2);
    expect(buyThunks.handleRequestThunk).toHaveBeenLastCalledWith(
        expect.objectContaining({
            receiveAddress: 'rReceiveAddress',
        }),
    );
});

it('sets the trade API key of the receive account before fetching quotes', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.receiveAccountChanged({ accountKey: receiveAccount.key }));
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(tradingThunks.setTradeApiKeyThunk).toHaveBeenCalledWith({ account: receiveAccount });
    expect(
        Math.min(...jest.mocked(tradingThunks.setTradeApiKeyThunk).mock.invocationCallOrder),
    ).toBeLessThan(Math.min(...jest.mocked(buyThunks.handleRequestThunk).mock.invocationCallOrder));
    expect(buyThunks.handleRequestThunk).toHaveBeenCalledWith(
        expect.objectContaining({
            receiveAddress: receiveAccountAddress,
        }),
    );
});

it('sets the trade API key of the receive account before every quotes refetch', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.receiveAccountChanged({ accountKey: receiveAccount.key }));
    jest.mocked(selectTradingQuoteRefetchingState).mockReturnValue(runningRefetching);
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);
    jest.mocked(tradingThunks.setTradeApiKeyThunk).mockClear();
    jest.mocked(buyThunks.handleRequestThunk).mockClear();

    await jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);

    expect(tradingThunks.setTradeApiKeyThunk).toHaveBeenCalledTimes(1);
    expect(tradingThunks.setTradeApiKeyThunk).toHaveBeenCalledWith({ account: receiveAccount });
    expect(buyThunks.handleRequestThunk).toHaveBeenCalledTimes(1);
    expect(
        Math.min(...jest.mocked(tradingThunks.setTradeApiKeyThunk).mock.invocationCallOrder),
    ).toBeLessThan(Math.min(...jest.mocked(buyThunks.handleRequestThunk).mock.invocationCallOrder));
});

it('refetches quotes with the buy catalog in the query cache at the time of the refetch', async () => {
    const queryClient = mockTradingQueryClient({ buyCatalog });
    const store = createStore(queryClient);

    store.dispatch(buyFormActions.opened());
    jest.mocked(selectTradingQuoteRefetchingState).mockReturnValue(runningRefetching);
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);
    queryClient.setQueryData(getBuyCatalogQueryOptions().queryKey, {
        ...buyCatalog,
        buyInfo: { ...buyCatalog.buyInfo, country: 'unknown' },
    });

    await jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);

    expect(buyThunks.handleRequestThunk).toHaveBeenLastCalledWith(
        expect.objectContaining({
            country: 'unknown',
        }),
    );
});

it('skips a quotes refetch while the form has no complete request', async () => {
    const queryClient = mockTradingQueryClient({ buyCatalog });
    const store = createStore(queryClient);

    store.dispatch(buyFormActions.opened());
    jest.mocked(selectTradingQuoteRefetchingState).mockReturnValue(runningRefetching);
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);
    jest.mocked(getCachedBuyFormAsset).mockReturnValue(undefined);
    jest.mocked(buyThunks.handleRequestThunk).mockClear();

    await jest.advanceTimersByTimeAsync(TRADE_API_RELOAD_QUOTES_AFTER_SECONDS * 1000);

    expect(buyThunks.handleRequestThunk).not.toHaveBeenCalled();
});
