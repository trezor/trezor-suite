import { useSelector } from 'react-redux';

import { type AssetTableState, selectWalletAssetUnstakedAccounts } from '@suite-common/assets';
import { useNativeYieldVault } from '@suite-common/earn-stablecoin';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { Box } from '@suite-native/atoms';
import { EthEarnPromoBanner } from '@suite-native/banners';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AssetDetailStakingRewardsBanner } from './AssetDetailStakingRewardsBanner';
import { useNavigateToEarn } from './useNavigateToEarn';

type AssetDetailStakingBannerContentProps = {
    assetKey: WalletAssetKey;
    networkSymbol: NetworkSymbol;
};

export const AssetDetailStakingBannerContent = ({
    assetKey,
    networkSymbol,
}: AssetDetailStakingBannerContentProps) => {
    const primaryAccount = useSelector((state: AssetTableState) =>
        selectWalletAssetUnstakedAccounts(state, assetKey).at(0),
    );
    const { hasYieldOption } = useNativeYieldVault({ account: primaryAccount });
    const navigateToEarn = useNavigateToEarn();

    if (primaryAccount === undefined) {
        return null;
    }

    return (
        <Box paddingHorizontal="sp20">
            {hasYieldOption ? (
                <EthEarnPromoBanner account={primaryAccount} onExplore={navigateToEarn} />
            ) : (
                <AssetDetailStakingRewardsBanner
                    assetKey={assetKey}
                    networkSymbol={networkSymbol}
                    onExplore={navigateToEarn}
                />
            )}
        </Box>
    );
};
