import {
    hasTradingSellProviders,
    useTradingInfoCatalogQuery,
    useTradingSellCatalogQuery,
} from '@suite-common/trading';

export const useSellData = () => {
    const { isLoading: isInfoCatalogLoading, refetch: refetchInfoCatalog } =
        useTradingInfoCatalogQuery();
    const {
        data: hasProviders = false,
        isLoading,
        isRefetching,
        refetch: refetchSellCatalog,
    } = useTradingSellCatalogQuery({ select: hasTradingSellProviders });

    const refetch = () => {
        refetchInfoCatalog();
        refetchSellCatalog();
    };

    return {
        // First load, or a retry from the offline screen; a background reload keeps the form.
        isLoading: isInfoCatalogLoading || (!hasProviders && (isLoading || isRefetching)),
        hasProviders,
        refetch,
    };
};
