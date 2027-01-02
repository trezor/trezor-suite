import {
    type AssetTableState,
    selectWalletAssetAmount,
    selectWalletAssetContractAddress,
    selectWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import {
    type StakingAccessRootState,
    selectDeviceActiveStakingPositionEntriesBySymbol,
    selectIsStakingManageableSymbol,
    selectIsStakingSupportedSymbol,
} from '@suite-common/earn-staking';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { type BannerFlagsSliceRootState, selectIsEarnBannerClosed } from '@suite-native/banners';

export type AssetDetailStakingBannerState = AssetTableState &
    BannerFlagsSliceRootState &
    StakingAccessRootState;

const selectIsWalletAssetStakingSupported = (
    state: AssetTableState,
    assetKey: WalletAssetKey | undefined,
): boolean => {
    const networkSymbol = selectWalletAssetNetworkSymbol(state, assetKey);

    return (
        networkSymbol !== undefined &&
        selectWalletAssetContractAddress(state, assetKey) === undefined &&
        selectIsStakingSupportedSymbol(state, networkSymbol)
    );
};

export const selectShouldShowWalletAssetEarnSection = (
    state: AssetTableState,
    assetKey: WalletAssetKey | undefined,
): boolean => {
    const amount = selectWalletAssetAmount(state, assetKey);

    return (
        amount !== undefined &&
        isPositiveBalance(amount) &&
        selectIsWalletAssetStakingSupported(state, assetKey)
    );
};

export const selectShouldShowAssetDetailStakingBanner = (
    state: AssetDetailStakingBannerState,
    assetKey: WalletAssetKey | undefined,
): boolean => {
    const networkSymbol = selectWalletAssetNetworkSymbol(state, assetKey);

    return (
        networkSymbol !== undefined &&
        selectIsWalletAssetStakingSupported(state, assetKey) &&
        selectIsStakingManageableSymbol(state, networkSymbol) &&
        !selectIsEarnBannerClosed(state, networkSymbol) &&
        selectDeviceActiveStakingPositionEntriesBySymbol(state, networkSymbol).length === 0
    );
};
