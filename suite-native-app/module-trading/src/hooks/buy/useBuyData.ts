import {
    hasTradingBuyProviders,
    useTradingBuyCatalogQuery,
    useTradingInfoCatalogQuery,
} from '@suite-common/trading';

export const useBuyData = () => {
    const { isLoading: isInfoCatalogLoading, refetch: refetchInfoCatalog } =
        useTradingInfoCatalogQuery();
    const {
        data: hasProviders = false,
        isLoading,
        isRefetching,
        refetch: refetchBuyCatalog,
    } = useTradingBuyCatalogQuery({ select: hasTradingBuyProviders });

    const refetch = () => {
        refetchInfoCatalog();
        refetchBuyCatalog();
    };

    return {
        // First load, or a retry from the offline screen; a background reload keeps the form.
        isLoading: isInfoCatalogLoading || (!hasProviders && (isLoading || isRefetching)),
        hasProviders,
        refetch,
    };
};
