import { useEffect } from 'react';

import {
    hasTradingBuyProviders,
    tradingThunks,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const useBuyData = () => {
    const { dispatch } = useServices(injectDispatch);
    const {
        data: hasProviders = false,
        isPending,
        isFetching,
        refetch: refetchBuyCatalog,
    } = useTradingBuyCatalogQuery({ select: hasTradingBuyProviders });

    useEffect(() => {
        dispatch(tradingThunks.loadTradingCatalogsThunk({ catalogs: ['info'] }));
    }, [dispatch]);

    const refetch = () => {
        dispatch(tradingThunks.loadTradingCatalogsThunk({ catalogs: ['info'], forceReload: true }));
        refetchBuyCatalog();
    };

    return {
        isLoading: !hasProviders && (isPending || isFetching),
        hasProviders,
        refetch,
    };
};
