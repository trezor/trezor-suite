import { createQueryClient } from '@suite-common/react-query';

import {
    type TradingBuyCatalog,
    getTradingBuyCatalogQueryOptions,
} from '../src/queries/catalogs/useTradingBuyCatalogQuery';
import {
    type TradingExchangeCatalog,
    getTradingExchangeCatalogQueryOptions,
} from '../src/queries/catalogs/useTradingExchangeCatalogQuery';
import {
    type TradingSellCatalog,
    getTradingSellCatalogQueryOptions,
} from '../src/queries/catalogs/useTradingSellCatalogQuery';
import { type LoadInitialDataThunkDeps } from '../src/thunks/common/loadInitialDataThunk';

type MockTradingQueryClientParams = {
    buyCatalog?: TradingBuyCatalog;
    sellCatalog?: TradingSellCatalog;
    exchangeCatalog?: TradingExchangeCatalog;
};

// A new client per store, so no test reuses a catalog that another test loaded.
export const mockTradingQueryClient = ({
    buyCatalog,
    sellCatalog,
    exchangeCatalog,
}: MockTradingQueryClientParams = {}): LoadInitialDataThunkDeps['services']['queryClient'] => {
    const queryClient = createQueryClient({ shouldRefetchOnEvents: false });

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
