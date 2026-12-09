import { queryOptions, tradingQueryKeys } from '@suite-common/react-query';

import { TRADE_API_RELOAD_DATA_AFTER_MS, TRADING_ANONYMOUS_ID } from '../../constants';
import { type TradingCatalog } from '../../thunks/common/tradingCatalogs';
import { tradeApi } from '../../tradeApi';

export type TradingCatalogQueryKey = ReturnType<typeof tradingQueryKeys.catalog>;

export const getTradingCatalogQueryOptions = <TCatalog>(
    catalog: TradingCatalog,
    fetchCatalog: () => Promise<TCatalog>,
) =>
    queryOptions({
        queryKey: tradingQueryKeys.catalog(catalog),
        queryFn: () => {
            if (!tradeApi.getCurrentApiKey()) {
                tradeApi.createAnonymousApiKey(TRADING_ANONYMOUS_ID);
            }

            return fetchCatalog();
        },
        staleTime: TRADE_API_RELOAD_DATA_AFTER_MS,
        gcTime: Infinity,
        // A catalog holds sets and maps, which structural sharing cannot compare.
        structuralSharing: false,
    });
