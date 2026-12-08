import { useSelector } from 'react-redux';

import { useTradingBuyCatalogCryptoIds, useTradingBuyCatalogQuery } from '@suite-common/trading';
import {
    selectBuyFormDefaultValues,
    selectCatalogTradeableAssets,
} from '@suite-native/trading-state';

type CatalogTradeableAssetsState = Parameters<typeof selectCatalogTradeableAssets>[0];
type BuyFormDefaultValuesState = Parameters<typeof selectBuyFormDefaultValues>[0];

/**
 * The buy tradeable assets selector bound to the crypto ids of the buy catalog query.
 */
export const useSelectBuyTradeableAssets = () => {
    const buyCatalogCryptoIds = useTradingBuyCatalogCryptoIds();

    return (state: CatalogTradeableAssetsState) =>
        selectCatalogTradeableAssets(state, buyCatalogCryptoIds);
};

export const useBuyTradeableAssets = () => {
    const selectBuyAssets = useSelectBuyTradeableAssets();

    return useSelector(selectBuyAssets);
};

export const useBuyFormDefaultValues = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();

    return useSelector((state: BuyFormDefaultValuesState) =>
        selectBuyFormDefaultValues(state, buyCatalog),
    );
};
