import { createQueryClient } from '@suite-common/react-query';

import {
    type TradingBuyCatalog,
    getTradingBuyCatalogQueryOptions,
} from '../src/queries/catalogs/useTradingBuyCatalogQuery';
import { type LoadInitialDataThunkDeps } from '../src/thunks/common/loadInitialDataThunk';

type MockTradingQueryClientParams = {
    buyCatalog?: TradingBuyCatalog;
};

// A new client per store, so no test reuses a catalog that another test loaded.
export const mockTradingQueryClient = ({
    buyCatalog,
}: MockTradingQueryClientParams = {}): LoadInitialDataThunkDeps['services']['queryClient'] => {
    const queryClient = createQueryClient({ shouldRefetchOnEvents: false });

    if (buyCatalog) {
        queryClient.setQueryData(getTradingBuyCatalogQueryOptions().queryKey, buyCatalog);
    }

    return queryClient;
};
