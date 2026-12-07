import {
    type AssetTableState,
    selectCappedAssetKeysByNetwork,
    selectDisplayedNetworkSymbols,
    selectDisplayedWalletAssetKeys,
    selectHomeAssetGrouping,
} from '@suite-common/assets';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

export type PortfolioAssetListEntry =
    { type: 'network'; symbol: NetworkSymbol } | { type: 'asset'; assetKey: WalletAssetKey };

const createMemoizedSelector = createWeakMapSelector.withTypes<AssetTableState>();

const toAssetEntries = (assetKeys: readonly WalletAssetKey[]): PortfolioAssetListEntry[] =>
    assetKeys.map(assetKey => ({ type: 'asset', assetKey }));

export const selectPortfolioAssetListEntries = createMemoizedSelector(
    [
        selectHomeAssetGrouping,
        selectDisplayedWalletAssetKeys,
        selectDisplayedNetworkSymbols,
        selectCappedAssetKeysByNetwork,
    ],
    (
        grouping,
        assetKeys,
        networkSymbols,
        assetKeysByNetwork,
    ): readonly PortfolioAssetListEntry[] => {
        switch (grouping) {
            case 'default':
                return toAssetEntries(assetKeys);
            case 'networks':
                return networkSymbols.flatMap((symbol): PortfolioAssetListEntry[] => [
                    { type: 'network', symbol },
                    ...toAssetEntries(assetKeysByNetwork.get(symbol) ?? []),
                ]);
            default:
                return exhaustive(grouping);
        }
    },
);
