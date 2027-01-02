import {
    type QueryClient,
    type UseQueryOptions,
    queryOptions,
    tradingQueryKeys,
    useQuery,
} from '@suite-common/react-query';

import { TRADE_API_RELOAD_DATA_AFTER_MS, TRADING_ANONYMOUS_ID } from '../../constants';
import { tradeApi } from '../../tradeApi';

type TradingCatalog = 'info' | 'buy' | 'sell' | 'exchange';

type TradingCatalogQueryKey = ReturnType<typeof tradingQueryKeys.catalog>;

export const createCatalogQuery = <TCatalog>(
    catalog: TradingCatalog,
    fetchCatalog: () => Promise<TCatalog>,
) => {
    const queryKey = tradingQueryKeys.catalog(catalog);

    const getQueryOptions = () =>
        queryOptions({
            queryKey,
            queryFn: () => {
                if (!tradeApi.getCurrentApiKey()) {
                    tradeApi.createAnonymousApiKey(TRADING_ANONYMOUS_ID);
                }

                return fetchCatalog();
            },
            staleTime: TRADE_API_RELOAD_DATA_AFTER_MS,
            gcTime: Infinity,
            refetchOnMount: true,
            // A catalog holds sets and maps, which structural sharing cannot compare.
            structuralSharing: false,
        });

    const getCachedCatalog = (queryClient: QueryClient) =>
        queryClient.getQueryData<TCatalog>(queryKey);

    const ensureCatalog = (queryClient: QueryClient) =>
        queryClient.query({
            ...getQueryOptions(),
            staleTime: 'static',
        });

    const useCatalogQuery = <TData = TCatalog>(
        options?: Omit<
            UseQueryOptions<TCatalog, Error, TData, TradingCatalogQueryKey>,
            'queryKey' | 'queryFn'
        >,
    ) =>
        useQuery({
            ...getQueryOptions(),
            ...options,
            // Restated so useQuery infers TData from the selector.
            select: options?.select,
        });

    return { getQueryOptions, getCachedCatalog, ensureCatalog, useCatalogQuery };
};
