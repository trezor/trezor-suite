import type { CryptoId } from 'invity-api';

import { selectTradingCatalogSupportedCryptoIds, selectTradingCoins } from '@suite-common/trading';
import { FeatureFlag, selectIsFeatureFlagEnabled } from '@suite-native/feature-flags';
import { coinInfoToTradeableAsset } from '@suite-native/trading-atoms';

import { createTradingWithFeatureFlagsMemoizedSelector } from '../reducers';
import { getAssetByEnabledNetworksFilter } from '../utils';

/**
 * The assets of a trading catalog's crypto ids that the coin info lists on an enabled network.
 */
export const selectCatalogTradeableAssets = createTradingWithFeatureFlagsMemoizedSelector(
    [
        (state, catalogCryptoIds: ReadonlySet<CryptoId> | undefined) =>
            selectTradingCatalogSupportedCryptoIds(state, catalogCryptoIds),
        selectTradingCoins,
        state => selectIsFeatureFlagEnabled(state, FeatureFlag.AreDebugOnlyNetworksEnabled),
        state => selectIsFeatureFlagEnabled(state, FeatureFlag.AreExperimentalOnlyNetworksEnabled),
    ],
    (cryptoIds, coins, areDebugOnlyNetworksEnabled, areExperimentalOnlyNetworksEnabled) => {
        if (!coins) {
            return [];
        }

        return cryptoIds
            .flatMap(cryptoId => {
                const coinInfo = coins[cryptoId];
                if (!coinInfo) {
                    return [];
                }

                return [coinInfoToTradeableAsset(cryptoId, coinInfo)];
            })
            .filter(
                getAssetByEnabledNetworksFilter(
                    areDebugOnlyNetworksEnabled,
                    areExperimentalOnlyNetworksEnabled,
                ),
            );
    },
);
