import { useSelector } from 'react-redux';

import { usePreferredCurrencyUsdThreshold } from '@suite-common/trading';
import { selectTradeableAssetBalances } from '@suite-native/trading-state';
import { type TradeableAsset } from '@suite-native/trading-types';

import { useTradeableAssetsFilteredData } from './useTradeableAssetsFilteredData';

export const useTradingTradeableAssetsFilteredData = (assets: TradeableAsset[]) => {
    const assetBalances = useSelector(selectTradeableAssetBalances);
    const preferredCurrencyUsdThreshold = usePreferredCurrencyUsdThreshold();

    const data = useTradeableAssetsFilteredData({
        assets,
        assetBalances,
        preferredCurrencyUsdThreshold,
    });

    return {
        ...data,
        assetBalances,
    };
};
