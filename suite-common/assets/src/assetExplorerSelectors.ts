import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { type ExplorerState, type WalletAssetKey, selectExplorer } from '@suite-common/wallet-core';
import { getTokenExplorerUrl } from '@suite-common/wallet-utils';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type AssetsRootState, selectAssetTokenInfo } from './assetSelectors';
import {
    type AssetTableState,
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetContractAddress,
    selectWalletAssetNetworkSymbol,
} from './homeAssetTableSelectors';

type AssetTokenInfoState = AssetsRootState & AssetTableState;

export type AssetExplorerState = AssetTokenInfoState & ExplorerState;

type SelectAssetField<T> = (
    state: AssetTableState,
    assetKey: WalletAssetKey | undefined,
    deviceKey: DeviceKey | undefined,
) => T;

const createSelectTokenInfo =
    (
        selectNetworkSymbol: SelectAssetField<NetworkSymbol | undefined>,
        selectContractAddress: SelectAssetField<TokenAddress | undefined>,
    ) =>
    (
        state: AssetTokenInfoState,
        assetKey: WalletAssetKey | undefined,
        deviceKey: DeviceKey | undefined,
    ) => {
        const networkSymbol = selectNetworkSymbol(state, assetKey, deviceKey);
        const contractAddress = selectContractAddress(state, assetKey, deviceKey);

        return networkSymbol === undefined || contractAddress === undefined
            ? null
            : selectAssetTokenInfo(state, networkSymbol, contractAddress, deviceKey);
    };

const createSelectExplorerUrl =
    (
        selectNetworkSymbol: SelectAssetField<NetworkSymbol | undefined>,
        selectTokenInfo: (
            state: AssetTokenInfoState,
            assetKey: WalletAssetKey | undefined,
            deviceKey: DeviceKey | undefined,
        ) => TokenInfo | null,
    ) =>
    (
        state: AssetExplorerState,
        assetKey: WalletAssetKey | undefined,
        deviceKey: DeviceKey | undefined,
    ): string | undefined => {
        const networkSymbol = selectNetworkSymbol(state, assetKey, deviceKey);
        const explorer = selectExplorer(state, networkSymbol);

        if (networkSymbol === undefined || explorer === undefined) {
            return undefined;
        }

        const tokenInfo = selectTokenInfo(state, assetKey, deviceKey);

        return tokenInfo === null
            ? `${explorer.base}${explorer.queryString ?? ''}`
            : getTokenExplorerUrl(explorer, getNetwork(networkSymbol).networkType, tokenInfo);
    };

export const selectWalletAssetTokenInfo = createSelectTokenInfo(
    (state, assetKey, deviceKey) =>
        selectWalletAssetNetworkSymbol(state, assetKey, false, deviceKey),
    (state, assetKey, deviceKey) =>
        selectWalletAssetContractAddress(state, assetKey, false, deviceKey),
);

export const selectWalletAssetExplorerUrl = createSelectExplorerUrl(
    (state, assetKey, deviceKey) =>
        selectWalletAssetNetworkSymbol(state, assetKey, false, deviceKey),
    selectWalletAssetTokenInfo,
);

export const selectListedWalletAssetTokenInfo = createSelectTokenInfo(
    selectListedWalletAssetNetworkSymbol,
    selectListedWalletAssetContractAddress,
);

export const selectListedWalletAssetExplorerUrl = createSelectExplorerUrl(
    selectListedWalletAssetNetworkSymbol,
    selectListedWalletAssetTokenInfo,
);
