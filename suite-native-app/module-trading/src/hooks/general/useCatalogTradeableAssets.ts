import { useMemo } from 'react';

import type { CryptoId } from 'invity-api';

import { useTradingCoins } from '@suite-common/trading';
import { FeatureFlag, useFeatureFlag } from '@suite-native/feature-flags';
import { getCatalogTradeableAssets } from '@suite-native/trading-state';

export const useCatalogTradeableAssets = (cryptoIds: readonly CryptoId[]) => {
    const coins = useTradingCoins();
    const areDebugOnlyNetworksEnabled = useFeatureFlag(FeatureFlag.AreDebugOnlyNetworksEnabled);
    const areExperimentalOnlyNetworksEnabled = useFeatureFlag(
        FeatureFlag.AreExperimentalOnlyNetworksEnabled,
    );

    return useMemo(
        () =>
            getCatalogTradeableAssets({
                cryptoIds,
                coins,
                areDebugOnlyNetworksEnabled,
                areExperimentalOnlyNetworksEnabled,
            }),
        [cryptoIds, coins, areDebugOnlyNetworksEnabled, areExperimentalOnlyNetworksEnabled],
    );
};
