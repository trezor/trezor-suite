import { useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import { injectQueryClient } from '@suite-common/react-query';
import {
    TRADING_SECTION_CATALOGS,
    TRADING_STORE_CATALOGS,
    getTradingBuyCatalogQueryOptions,
    selectIsTradingSellFullyLoaded,
    tradingThunks,
    useTradingCatalogStatus,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useSellData = () => {
    const { dispatch } = useServices(injectDispatch);
    const { queryClient } = useServices(injectQueryClient);

    const loadData = useCallback(
        (forceReload = true) => {
            queryClient.query(getTradingBuyCatalogQueryOptions()).catch(() => undefined);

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
        TRADING_SECTION_CATALOGS.sell,
    );
    const isFullyLoaded = useSelector(selectIsTradingSellFullyLoaded);

    return { isLoading, lastLoadedTimestamp, isFullyLoaded, refetch: loadData };
};
