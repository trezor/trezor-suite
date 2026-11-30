import { type RouteParams, type RouterRootState, selectRouterParams } from '@suite/router';
import {
    type AssetTableState,
    selectWalletAssetKey,
    selectWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { toTokenAddress } from '@suite-common/tokens';
import { type WalletAssetKey } from '@suite-common/wallet-core';

export type RoutedAssetState = RouterRootState & AssetTableState;

export const selectAssetKeyByRouteParams = (
    state: AssetTableState,
    params: RouteParams | undefined,
): WalletAssetKey | undefined => {
    if (params?.symbol === undefined) {
        return undefined;
    }

    const assetKey = selectWalletAssetKey(
        state,
        params.symbol,
        params.contractAddress === undefined ? undefined : toTokenAddress(params.contractAddress),
    );

    return assetKey !== undefined && selectWalletAssetNetworkSymbol(state, assetKey) !== undefined
        ? assetKey
        : undefined;
};

export const selectRoutedAssetKey = (state: RoutedAssetState) =>
    selectAssetKeyByRouteParams(state, selectRouterParams(state));
