import {
    type AssetTableState,
    selectWalletAssetAmount,
    selectWalletAssetContractAddress,
    selectWalletAssetNetworkSymbol,
    selectWalletAssetUnstakedAccounts,
} from '@suite-common/assets';
import {
    selectIsStakingSupportedSymbol,
    selectStakeableStakingProductDescriptorBySymbol,
} from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { type BannerFlagsSliceRootState, selectIsEarnBannerClosed } from '@suite-native/banners';

export type AssetDetailStakingBannerState = AssetTableState & BannerFlagsSliceRootState;

const NO_ACCOUNTS: readonly Account[] = [];

const selectIsWalletAssetStakingSupported = (
    state: AssetTableState,
    assetKey: WalletAssetKey | undefined,
    deviceKey: DeviceKey | undefined,
): boolean => {
    const networkSymbol = selectWalletAssetNetworkSymbol(state, assetKey, false, deviceKey);

    return (
        networkSymbol !== undefined &&
        selectWalletAssetContractAddress(state, assetKey, false, deviceKey) === undefined &&
        selectIsStakingSupportedSymbol(state, networkSymbol)
    );
};

export const selectShouldShowWalletAssetEarnSection = (
    state: AssetTableState,
    assetKey: WalletAssetKey | undefined,
    deviceKey: DeviceKey | undefined,
): boolean => {
    const amount = selectWalletAssetAmount(state, assetKey, false, deviceKey);

    return (
        amount !== undefined &&
        isPositiveBalance(amount) &&
        selectIsWalletAssetStakingSupported(state, assetKey, deviceKey)
    );
};

// The banner promotes a product the platform shows.
export const selectWalletAssetStakingBannerAccounts = (
    state: AssetDetailStakingBannerState,
    assetKey: WalletAssetKey | undefined,
    deviceKey: DeviceKey | undefined,
): readonly Account[] => {
    const networkSymbol = selectWalletAssetNetworkSymbol(state, assetKey, false, deviceKey);

    if (
        networkSymbol === undefined ||
        !selectIsWalletAssetStakingSupported(state, assetKey, deviceKey) ||
        selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol) === null ||
        selectIsEarnBannerClosed(state, networkSymbol)
    ) {
        return NO_ACCOUNTS;
    }

    return selectWalletAssetUnstakedAccounts(state, assetKey, deviceKey);
};
