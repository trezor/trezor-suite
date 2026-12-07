import { useEffect } from 'react';

import {
    hasTradingSellProviders,
    tradingThunks,
    useTradingSellCatalogQuery,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useSellData = () => {
    const { dispatch } = useServices(injectDispatch);
    const {
        data: hasProviders = false,
        isPending,
        isFetching,
        refetch: refetchSellCatalog,
    } = useTradingSellCatalogQuery({ select: hasTradingSellProviders });

    useEffect(() => {
        dispatch(tradingThunks.loadTradingCatalogsThunk({ catalogs: ['info'] }));
    }, [dispatch]);

    const refetch = () => {
        dispatch(tradingThunks.loadTradingCatalogsThunk({ catalogs: ['info'], forceReload: true }));
        refetchSellCatalog();
    };

    return {
        isLoading: !hasProviders && (isPending || isFetching),
        hasProviders,
        refetch,
    };
};
