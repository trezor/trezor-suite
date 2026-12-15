import { type RouterRootState, selectRouterParams } from '@suite/router';
import {
    type AssetTableState,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetKey,
} from '@suite-common/assets';
import { type DeviceKey } from '@suite-common/suite-types';
import { toTokenAddress } from '@suite-common/tokens';
import { type WalletAssetKey } from '@suite-common/wallet-core';

export type RoutedAssetState = RouterRootState & AssetTableState;

export const selectRoutedAssetKey = (
    state: RoutedAssetState,
    deviceKey: DeviceKey | undefined,
): WalletAssetKey | undefined => {
    const params = selectRouterParams(state);

    if (params === undefined || !('symbol' in params) || params.symbol === undefined) {
        return undefined;
    }

    const contractAddress = 'contractAddress' in params ? params.contractAddress : undefined;
    const assetKey = selectWalletAssetKey(
        state,
        params.symbol,
        contractAddress === undefined ? undefined : toTokenAddress(contractAddress),
    );

    return assetKey !== undefined &&
        selectListedWalletAssetNetworkSymbol(state, assetKey, deviceKey) !== undefined
        ? assetKey
        : undefined;
};
