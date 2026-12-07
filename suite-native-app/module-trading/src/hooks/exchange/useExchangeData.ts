import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { injectQueryClient } from '@suite-common/react-query';
import {
    TRADING_SECTION_CATALOGS,
    TRADING_STORE_CATALOGS,
    getTradingBuyCatalogQueryOptions,
    getTradingSellCatalogQueryOptions,
    selectIsTradingExchangeFullyLoaded,
    tradingThunks,
    useTradingCatalogStatus,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useExchangeData = () => {
    const { dispatch } = useServices(injectDispatch);
    const { queryClient } = useServices(injectQueryClient);

    const loadData = useCallback(
        (forceReload = true) => {
            queryClient.query(getTradingBuyCatalogQueryOptions()).catch(() => undefined);
            queryClient.query(getTradingSellCatalogQueryOptions()).catch(() => undefined);

            return dispatch(
                tradingThunks.loadTradingCatalogsThunk({
                    // Every catalog, so that switching the trading tabs is instant.
                    catalogs: TRADING_STORE_CATALOGS,
                    forceReload,
                }),
            );
        },
        [dispatch, queryClient],
    );

    useEffect(() => {
        loadData(false);
    }, [loadData]);

    const { isLoading, lastLoadedTimestamp } = useTradingCatalogStatus(
        TRADING_SECTION_CATALOGS.exchange,
    );
    const isFullyLoaded = useSelector(selectIsTradingExchangeFullyLoaded);

    return { isLoading, lastLoadedTimestamp, isFullyLoaded, refetch: loadData };
};
