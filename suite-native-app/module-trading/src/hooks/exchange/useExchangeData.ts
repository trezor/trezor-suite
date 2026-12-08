import { useEffect } from 'react';

import {
    hasTradingExchangeProviders,
    tradingThunks,
    useTradingExchangeCatalogQuery,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useExchangeData = () => {
    const { dispatch } = useServices(injectDispatch);
    const {
        data: hasProviders = false,
        isPending,
        isFetching,
        refetch: refetchExchangeCatalog,
    } = useTradingExchangeCatalogQuery({ select: hasTradingExchangeProviders });

    useEffect(() => {
        dispatch(tradingThunks.loadTradingCatalogsThunk({ catalogs: ['info'] }));
    }, [dispatch]);

    const refetch = () => {
        dispatch(tradingThunks.loadTradingCatalogsThunk({ catalogs: ['info'], forceReload: true }));
        refetchExchangeCatalog();
    };

    return {
        isLoading: !hasProviders && (isPending || isFetching),
        hasProviders,
        refetch,
    };
};
