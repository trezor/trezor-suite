import { type Middleware, type UnknownAction, configureStore } from '@reduxjs/toolkit';

import { updateFiatRatesThunk } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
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
import { type BuyCatalog } from '../../queries/catalogs/useBuyCatalogQuery';
import { type TradingAssetOption } from '../../types';
import { tradingFormsReducer } from '../tradingFormsReducer';

type ListenerTestState = BuyFormSelectorState & { rate: number };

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
        selectBuyFormIsAmountInSats: () => false,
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

const receiveAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const receiveAccountAddress = 'bc1qreceive';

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
        },
        middleware: getDefaultMiddleware =>
            getDefaultMiddleware({ serializableCheck: false }).prepend(quotesListenerMiddleware),
    });
};

type TestStore = ReturnType<typeof createStore>;

const getDebouncedRequest = (store: TestStore) =>
    store.getState().tradingForms.buy.debouncedQuotesRequest?.request;

const isDebouncing = (store: TestStore) => store.getState().tradingForms.buy.isDebouncingQuotes;

beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(getCachedBuyFormAsset).mockReturnValue(asset);
});

afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
});

it('requests quotes for the open form using the catalog asset ID', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(getDebouncedRequest(store)).toEqual({
        fiatStringAmount: '100',
        country: undefined,
        receiveAddress: undefined,
        receiveCurrency: asset.id,
    });
});

it('drops the request and the running debounce when the form closes', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);
    store.dispatch(buyFormActions.amountChanged({ amount: '1000', amountInput: 'fiat' }));
    store.dispatch(buyFormActions.closed());
    await jest.advanceTimersByTimeAsync(300);

    expect(isDebouncing(store)).toBe(false);
    expect(getDebouncedRequest(store)).toBeUndefined();
});

it('does not request quotes for a closed form', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(getDebouncedRequest(store)).toBeUndefined();
});

it('requests quotes with the buy catalog in the query cache', async () => {
    const store = createStore(mockTradingQueryClient({ buyCatalog }));

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(getDebouncedRequest(store)).toMatchObject({ country: buyCatalog.buyInfo.country });
});

it('does not request quotes without the asset in the query cache', async () => {
    jest.mocked(getCachedBuyFormAsset).mockReturnValue(undefined);
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(isDebouncing(store)).toBe(false);
    expect(getDebouncedRequest(store)).toBeUndefined();
});

it('debounces quotes after a fiat rate update', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'base-currency' }));
    await jest.advanceTimersByTimeAsync(300);
    store.dispatch({ type: updateFiatRatesThunk.fulfilled.type });
    await jest.advanceTimersByTimeAsync(299);
    expect(isDebouncing(store)).toBe(true);

    await jest.advanceTimersByTimeAsync(1);
    expect(isDebouncing(store)).toBe(false);
});

it('requests quotes right away when the form opens', () => {
    const store = createStore();

    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    store.dispatch(buyFormActions.opened());

    expect(getDebouncedRequest(store)).toMatchObject({ fiatStringAmount: '100' });
});

it('requests quotes for the receive account of the form', async () => {
    const store = createStore();

    store.dispatch(buyFormActions.opened());
    store.dispatch(buyFormActions.receiveAccountChanged({ accountKey: receiveAccount.key }));
    store.dispatch(buyFormActions.amountChanged({ amount: '100', amountInput: 'fiat' }));
    await jest.advanceTimersByTimeAsync(300);

    expect(store.getState().tradingForms.buy.debouncedQuotesRequest).toMatchObject({
        request: { receiveAddress: receiveAccountAddress },
        receiveAccountKey: receiveAccount.key,
    });
});
