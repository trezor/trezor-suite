import { type QueryClient } from '@suite-common/react-query';

import {
    type TradingBuyCatalog,
    getCachedTradingBuyCatalog,
} from '../../queries/catalogs/useTradingBuyCatalogQuery';

export type BuyFormCatalogs = {
    buyCatalog: TradingBuyCatalog | undefined;
};

export const getCachedBuyFormCatalogs = (
    queryClient: QueryClient | undefined,
): BuyFormCatalogs => ({
    buyCatalog: queryClient ? getCachedTradingBuyCatalog(queryClient) : undefined,
});
