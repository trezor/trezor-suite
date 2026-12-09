import { useTradingBuyCatalogQuery } from '../queries/catalogs/useTradingBuyCatalogQuery';
import { useTradingExchangeCatalogQuery } from '../queries/catalogs/useTradingExchangeCatalogQuery';
import { useTradingInfoCatalogQuery } from '../queries/catalogs/useTradingInfoCatalogQuery';
import { useTradingSellCatalogQuery } from '../queries/catalogs/useTradingSellCatalogQuery';
import { type TradingType } from '../types';

export const useIsTradingSectionCatalogLoading = (type: TradingType) => {
    const { isLoading: isInfoCatalogLoading } = useTradingInfoCatalogQuery();
    const { isLoading: isBuyCatalogLoading } = useTradingBuyCatalogQuery({
        enabled: type === 'buy',
    });
    const { isLoading: isSellCatalogLoading } = useTradingSellCatalogQuery({
        enabled: type === 'sell',
    });
    const { isLoading: isExchangeCatalogLoading } = useTradingExchangeCatalogQuery({
        enabled: type === 'exchange',
    });

    return (
        isInfoCatalogLoading ||
        isBuyCatalogLoading ||
        isSellCatalogLoading ||
        isExchangeCatalogLoading
    );
};
