import { combineReducers } from '@reduxjs/toolkit';
import { type BuyListResponse, type FiatCurrenciesProps, type SellListResponse } from 'invity-api';

import { type QueryClientDep, tradingQueryKeys } from '@suite-common/react-query';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
} from '@suite-common/test-utils';
import { type WithServices } from '@trezor/redux-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';
import { createDeferred } from '@trezor/utils';

import { getTradingBuyCatalogQueryOptions } from './catalogs/useTradingBuyCatalogQuery';
import { getTradingExchangeCatalogQueryOptions } from './catalogs/useTradingExchangeCatalogQuery';
import { getTradingSellCatalogQueryOptions } from './catalogs/useTradingSellCatalogQuery';
import { useTradingCatalogStatus } from './useTradingCatalogStatus';
import { mockTradingQueryClient } from '../../mocks';
import { type TradingRootState, initialState } from '../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../reducers/tradingReducer';
import {
    type TradingCatalog,
    type TradingStoreCatalog,
    loadTradingCatalog,
} from '../thunks/common/tradingCatalogs';
import { tradeApi } from '../tradeApi';

jest.mock('../tradeApi');

const SERVER_URL = 'http://localhost:3330';
const LOADED_AT = 1_000_000;
const info = {
    coins: {},
    platforms: {},
    config: { btcSwapComposeTemplate: { extraOutputs: [] } },
};
const buyList: BuyListResponse = {
    country: 'CZ',
    providers: [],
    defaultAmountsOfFiatCurrencies: {} as FiatCurrenciesProps,
};
const sellList: SellListResponse = {
    country: 'CZ',
    providers: [],
};
const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

const initServices = () =>
    createTestCompositionRoot<WithServices<QueryClientDep>, TradingRootState>({
        reducer: {
            wallet: combineReducers({ trading: tradingReducer }),
        },
        preloadedState: {
            wallet: { trading: initialState },
        },
        services: () => ({ queryClient: mockTradingQueryClient() }),
    }).services;

type TestServices = ReturnType<typeof initServices>;

const loadCatalog = (services: TestServices, catalog: TradingStoreCatalog) =>
    loadTradingCatalog(catalog, {
        dispatch: services.store.dispatch,
        queryClient: services.queryClient,
        forceReload: false,
    });

const renderCatalogStatus = (services: TestServices, catalogs?: readonly TradingCatalog[]) =>
    renderHookWithStoreProvider(() => useTradingCatalogStatus(catalogs), { services });

describe('useTradingCatalogStatus', () => {
    beforeEach(() => {
        jest.resetAllMocks();
        jest.spyOn(Date, 'now').mockReturnValue(LOADED_AT);
        jest.mocked(tradeApi.getApiServerUrl).mockReturnValue(SERVER_URL);
        jest.mocked(tradeApi.getInfo).mockResolvedValue(info);
        jest.mocked(tradeApi.getBuyList).mockResolvedValue(buyList);
        jest.mocked(tradeApi.getSellList).mockResolvedValue(sellList);
        jest.mocked(tradeApi.getExchangeList).mockResolvedValue([]);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('is loading while a catalog fetch is in flight', async () => {
        const services = initServices();
        const pendingInfo = createDeferred<typeof info>();
        jest.mocked(tradeApi.getInfo).mockReturnValueOnce(pendingInfo.promise);
        const { result } = renderCatalogStatus(services);
        let infoLoad = Promise.resolve();

        act(() => {
            infoLoad = loadCatalog(services, 'info');
        });

        expect(result.current).toEqual({ isLoading: true, lastLoadedTimestamp: 0 });

        await act(async () => {
            pendingInfo.resolve(info);
            await infoLoad;
        });

        expect(result.current.isLoading).toBe(false);
    });

    it('stays at a zero timestamp while a requested catalog has not loaded', async () => {
        const services = initServices();
        const infoStatus = renderCatalogStatus(services, ['info']);
        const infoAndExchangeStatus = renderCatalogStatus(services, ['info', 'exchange']);

        await act(() => loadCatalog(services, 'info'));

        expect(infoStatus.result.current).toEqual({
            isLoading: false,
            lastLoadedTimestamp: LOADED_AT,
        });
        expect(infoAndExchangeStatus.result.current).toEqual({
            isLoading: false,
            lastLoadedTimestamp: 0,
        });
    });

    it('reports the oldest load once every requested catalog has loaded', async () => {
        const services = initServices();
        const { result } = renderCatalogStatus(services, ['info', 'exchange']);

        await act(() => loadCatalog(services, 'info'));
        jest.spyOn(Date, 'now').mockReturnValue(LOADED_AT + 1);
        await act(() => services.queryClient.query(getTradingExchangeCatalogQueryOptions()));

        expect(result.current).toEqual({ isLoading: false, lastLoadedTimestamp: LOADED_AT });
    });

    it('is loading by default while only the swap catalog fetches', async () => {
        const services = initServices();
        await Promise.all([
            loadCatalog(services, 'info'),
            services.queryClient.query(getTradingBuyCatalogQueryOptions()),
            services.queryClient.query(getTradingSellCatalogQueryOptions()),
        ]);
        const pendingExchangeList = createDeferred<[]>();
        jest.mocked(tradeApi.getExchangeList).mockReturnValueOnce(pendingExchangeList.promise);
        const { result } = renderCatalogStatus(services);
        let exchangeLoad: Promise<unknown> = Promise.resolve();

        act(() => {
            exchangeLoad = services.queryClient.query(getTradingExchangeCatalogQueryOptions());
        });

        expect(result.current).toEqual({ isLoading: true, lastLoadedTimestamp: 0 });

        await act(async () => {
            pendingExchangeList.resolve([]);
            await exchangeLoad;
        });

        expect(result.current).toEqual({ isLoading: false, lastLoadedTimestamp: LOADED_AT });
    });

    it('keeps the same status object across renders while no catalog changes', async () => {
        const services = initServices();
        await loadCatalog(services, 'info');
        const { result, rerender } = renderCatalogStatus(services, ['info']);
        const firstStatus = result.current;

        rerender();

        expect(result.current).toBe(firstStatus);
    });

    it('re-renders when the cache alone changes', () => {
        const services = initServices();
        const { result } = renderCatalogStatus(services, ['info']);

        act(() => {
            services.queryClient.setQueryData(tradingQueryKeys.catalog('info'), info);
        });

        expect(result.current).toEqual({ isLoading: false, lastLoadedTimestamp: LOADED_AT });
    });
});
