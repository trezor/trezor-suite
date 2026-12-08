import { useSelector } from 'react-redux';

import { useTradingExchangeCatalogBuyCryptoIds } from '@suite-common/trading';
import { selectCatalogTradeableAssets } from '@suite-native/trading-state';

type CatalogTradeableAssetsState = Parameters<typeof selectCatalogTradeableAssets>[0];

export const useSelectExchangeBuyTradeableAssets = () => {
    const exchangeCatalogBuyCryptoIds = useTradingExchangeCatalogBuyCryptoIds();

    return (state: CatalogTradeableAssetsState) =>
        selectCatalogTradeableAssets(state, exchangeCatalogBuyCryptoIds);
};

export const useExchangeBuyTradeableAssets = () => {
    const selectExchangeBuyAssets = useSelectExchangeBuyTradeableAssets();

    return useSelector(selectExchangeBuyAssets);
};
