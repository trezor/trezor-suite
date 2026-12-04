import { lruMemoize } from '@reduxjs/toolkit';

import {
    type Query,
    type QueryCacheNotifyEvent,
    type QueryClient,
    type QueryKey,
    partialMatchKey,
    tradingQueryKeys,
} from '@suite-common/react-query';
import { type Dispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { TRADE_API_RELOAD_DATA_AFTER_MS } from '../../constants';
import { tradingExchangeActions } from '../../reducers/exchangeReducer';
import { tradingSellActions } from '../../reducers/sellReducer';
import { tradingActions } from '../../reducers/tradingCommonReducer';
import { tradeApi } from '../../tradeApi';
import { type TradingType } from '../../types';
import { loadExchangeInfoThunk } from '../exchange/loadExchangeInfoThunk';
import { loadSellInfoThunk } from '../sell/loadSellInfoThunk';

export const TRADING_CATALOGS = ['info', 'buy', 'sell', 'exchange'] as const;

export type TradingCatalog = (typeof TRADING_CATALOGS)[number];

/**
 * The catalogs that the store still holds, which `loadTradingCatalog` loads.
 * The others have moved to their own query, which their hooks and readers load.
 */
export const TRADING_STORE_CATALOGS = [
    'info',
    'sell',
    'exchange',
] as const satisfies readonly TradingCatalog[];

export type TradingStoreCatalog = (typeof TRADING_STORE_CATALOGS)[number];

export const isTradingStoreCatalog = (catalog: TradingCatalog): catalog is TradingStoreCatalog =>
    (TRADING_STORE_CATALOGS as readonly TradingCatalog[]).includes(catalog);

/**
 * The catalogs each section reads: the coin info and the section's own catalog.
 * The screens of one trade, such as its detail, read the catalogs of the trade's section.
 */
export const TRADING_SECTION_CATALOGS: Record<TradingType, readonly TradingCatalog[]> = {
    buy: ['info', 'buy'],
    sell: ['info', 'sell'],
    exchange: ['info', 'exchange'],
};

const CATALOG_QUERY_KEY_PREFIX = tradingQueryKeys.catalogs();

export type TradingCatalogStatus = {
    isLoading: boolean;
    lastLoadedTimestamp: number;
};

type TradingCatalogLoadContext = {
    dispatch: Dispatch;
    queryClient: QueryClient;
    forceReload: boolean;
};

type CatalogLoad<TData> = Omit<TradingCatalogLoadContext, 'dispatch'> & {
    catalog: TradingStoreCatalog;
    fetchCatalog: () => Promise<TData>;
    saveCatalog: (catalogData: TData) => void;
};

// A failed coin info is cached as `null`, so it is stale at once and the next load retries it.
const getCatalogStaleTime = <TQueryFnData, TError, TData, TQueryKey extends QueryKey>(
    query: Query<TQueryFnData, TError, TData, TQueryKey>,
) => (query.state.data === null ? 0 : TRADE_API_RELOAD_DATA_AFTER_MS);

/**
 * Offline, a load fails fast into the empty fallbacks of `tradeApi` instead of pausing.
 * Only an unexpected error rejects a load, and retrying a bug does not fix it.
 * Structural sharing would deep-compare the multi-megabyte swap catalog and keep a second copy of it.
 */
const CATALOG_QUERY_OPTIONS = {
    staleTime: getCatalogStaleTime,
    // Never collected: the loading status reads the load time from this entry, while Redux holds the data.
    gcTime: Infinity,
    networkMode: 'always',
    retry: false,
    structuralSharing: false,
} as const;

const loadCatalog = async <TData>({
    catalog,
    queryClient,
    forceReload,
    fetchCatalog,
    saveCatalog,
}: CatalogLoad<TData>) => {
    const serverUrl = tradeApi.getApiServerUrl();
    // A load that raced a debug server switch belongs to the previous server.
    const saveCatalogOfServerInUse = (catalogData: TData) => {
        if (tradeApi.getApiServerUrl() === serverUrl) {
            saveCatalog(catalogData);
        }
    };

    let isFetched = false;
    const catalogData = await queryClient.query({
        ...CATALOG_QUERY_OPTIONS,
        queryKey: tradingQueryKeys.catalog(catalog),
        // Saved before the cache reports the load as finished, so its loading status never runs ahead of the store.
        queryFn: async () => {
            const fetchedCatalog = await fetchCatalog();
            isFetched = true;
            saveCatalogOfServerInUse(fetchedCatalog);

            return fetchedCatalog;
        },
        ...(forceReload && { staleTime: 0 }),
    });

    /**
     * A cache hit is saved too, because a catalog query hook fills the cache without the store.
     * Saving the object it already holds leaves the state untouched.
     */
    if (!isFetched) {
        saveCatalogOfServerInUse(catalogData);
    }
};

/**
 * Loads a catalog of the trade API server in use through the query cache and saves it to the store.
 */
export const loadTradingCatalog = (
    catalog: TradingStoreCatalog,
    { dispatch, ...context }: TradingCatalogLoadContext,
): Promise<void> => {
    switch (catalog) {
        case 'info':
            return loadCatalog({
                ...context,
                catalog,
                // The cache rejects `undefined`, which `getInfo` returns on a failed request.
                fetchCatalog: async () => (await tradeApi.getInfo()) ?? null,
                saveCatalog: info => {
                    // Skip saveInfo on failure so we never replace an existing catalog with empty data.
                    if (info) {
                        dispatch(tradingActions.saveInfo(info));
                    }
                },
            });
        case 'sell':
            return loadCatalog({
                ...context,
                catalog,
                fetchCatalog: () => dispatch(loadSellInfoThunk()).unwrap(),
                saveCatalog: sellInfo => dispatch(tradingSellActions.saveSellInfo(sellInfo)),
            });
        case 'exchange':
            return loadCatalog({
                ...context,
                catalog,
                fetchCatalog: () => dispatch(loadExchangeInfoThunk()).unwrap(),
                saveCatalog: exchangeInfo =>
                    dispatch(tradingExchangeActions.saveExchangeInfo(exchangeInfo)),
            });
        default:
            return exhaustive(catalog);
    }
};

/**
 * Calls back on the given events of any catalog query.
 * Changes of other queries do not concern the catalog readers.
 */
export const subscribeToTradingCatalogs = (
    queryClient: QueryClient,
    eventTypes: ReadonlySet<QueryCacheNotifyEvent['type']>,
    onCatalogChange: () => void,
) =>
    queryClient.getQueryCache().subscribe(({ type, query }) => {
        if (eventTypes.has(type) && partialMatchKey(query.queryKey, CATALOG_QUERY_KEY_PREFIX)) {
            onCatalogChange();
        }
    });

// The loading status reads the state of a catalog query, so only its updates and removal change it.
export const TRADING_CATALOG_STATUS_EVENT_TYPES: ReadonlySet<QueryCacheNotifyEvent['type']> =
    new Set(['updated', 'removed']);

// One object per status keeps the status hook's snapshot stable, for each of the 4 catalog lists that screens read.
const toTradingCatalogStatus = lruMemoize(
    (isLoading: boolean, lastLoadedTimestamp: number): TradingCatalogStatus => ({
        isLoading,
        lastLoadedTimestamp,
    }),
    { maxSize: 4 },
);

/**
 * The loading state of the given catalogs.
 */
export const getTradingCatalogStatus = (
    queryClient: QueryClient,
    catalogs: readonly TradingCatalog[],
): TradingCatalogStatus => {
    const queryStates = catalogs.map(catalog =>
        queryClient.getQueryState(tradingQueryKeys.catalog(catalog)),
    );

    return toTradingCatalogStatus(
        queryStates.some(queryState => queryState?.fetchStatus === 'fetching'),
        // Zero until every catalog has loaded at least once, and for an empty list.
        queryStates.length === 0
            ? 0
            : Math.min(...queryStates.map(queryState => queryState?.dataUpdatedAt ?? 0)),
    );
};
