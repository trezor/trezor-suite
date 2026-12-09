import {
    hasTradingExchangeProviders,
    useTradingExchangeCatalogQuery,
    useTradingInfoCatalogQuery,
} from '@suite-common/trading';

export const useExchangeData = () => {
    const { isLoading: isInfoCatalogLoading, refetch: refetchInfoCatalog } =
        useTradingInfoCatalogQuery();
    const {
        data: hasProviders = false,
        isLoading,
        isRefetching,
        refetch: refetchExchangeCatalog,
    } = useTradingExchangeCatalogQuery({ select: hasTradingExchangeProviders });

    const refetch = () => {
        refetchInfoCatalog();
        refetchExchangeCatalog();
    };

    return {
        // First load, or a retry from the offline screen; a background reload keeps the form.
        isLoading: isInfoCatalogLoading || (!hasProviders && (isLoading || isRefetching)),
        hasProviders,
        refetch,
    };
};
