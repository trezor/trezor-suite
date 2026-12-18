import { useBuyCatalogQuery } from '../queries/catalogs/useBuyCatalogQuery';
import { useTradingExchangeCatalogQuery } from '../queries/catalogs/useTradingExchangeCatalogQuery';
import { useTradingInfoCatalogQuery } from '../queries/catalogs/useTradingInfoCatalogQuery';
import { useTradingSellCatalogQuery } from '../queries/catalogs/useTradingSellCatalogQuery';

// The host reads none of the catalogs, so it never re-renders when they load.
const PREFETCH_QUERY_OPTIONS = { notifyOnChangeProps: [] };

export const usePrefetchTradingCatalogs = () => {
    useTradingInfoCatalogQuery(PREFETCH_QUERY_OPTIONS);
    useBuyCatalogQuery(PREFETCH_QUERY_OPTIONS);
    useTradingSellCatalogQuery(PREFETCH_QUERY_OPTIONS);
    useTradingExchangeCatalogQuery(PREFETCH_QUERY_OPTIONS);
};
