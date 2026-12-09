import { type QueryClient, createQueryClient } from '@suite-common/react-query';

import {
    type TradingBuyCatalog,
    getTradingBuyCatalogQueryOptions,
} from '../src/queries/catalogs/useTradingBuyCatalogQuery';
import {
    type TradingExchangeCatalog,
    getTradingExchangeCatalogQueryOptions,
} from '../src/queries/catalogs/useTradingExchangeCatalogQuery';
import {
    type TradingInfoCatalog,
    getTradingInfoCatalogQueryOptions,
} from '../src/queries/catalogs/useTradingInfoCatalogQuery';
import {
    type TradingSellCatalog,
    getTradingSellCatalogQueryOptions,
} from '../src/queries/catalogs/useTradingSellCatalogQuery';

type MockTradingQueryClientParams = {
    infoCatalog?: TradingInfoCatalog;
    buyCatalog?: TradingBuyCatalog;
    sellCatalog?: TradingSellCatalog;
    exchangeCatalog?: TradingExchangeCatalog;
};

// A new client per store, so no test reuses a catalog that another test loaded.
export const mockTradingQueryClient = ({
    infoCatalog,
    buyCatalog,
    sellCatalog,
    exchangeCatalog,
}: MockTradingQueryClientParams = {}): QueryClient => {
    const queryClient = createQueryClient({ shouldRefetchOnEvents: false });

    if (infoCatalog) {
        queryClient.setQueryData(getTradingInfoCatalogQueryOptions().queryKey, infoCatalog);
    }

    if (buyCatalog) {
        queryClient.setQueryData(getTradingBuyCatalogQueryOptions().queryKey, buyCatalog);
    }

    if (sellCatalog) {
        queryClient.setQueryData(getTradingSellCatalogQueryOptions().queryKey, sellCatalog);
    }

    if (exchangeCatalog) {
        queryClient.setQueryData(getTradingExchangeCatalogQueryOptions().queryKey, exchangeCatalog);
    }

    return queryClient;
};
