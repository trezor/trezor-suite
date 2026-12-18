import { useSelector } from 'react-redux';

import {
    useBuyCatalogQuery,
    useTradingBuySupportedCryptoIds,
    useTradingCoins,
} from '@suite-common/trading';
import { selectBuyFormDefaultValues } from '@suite-native/trading-state';

import { useCatalogTradeableAssets } from '../general/useCatalogTradeableAssets';

type BuyFormDefaultValuesState = Parameters<typeof selectBuyFormDefaultValues>[0];

export const useBuyTradeableAssets = () =>
    useCatalogTradeableAssets(useTradingBuySupportedCryptoIds());

export const useBuyFormDefaultValues = () => {
    const { data: buyCatalog } = useBuyCatalogQuery();
    const hasCoins = !!useTradingCoins();

    // The form waits for the coin info too, which its default asset needs.
    return useSelector((state: BuyFormDefaultValuesState) =>
        selectBuyFormDefaultValues(state, hasCoins ? buyCatalog : undefined),
    );
};
