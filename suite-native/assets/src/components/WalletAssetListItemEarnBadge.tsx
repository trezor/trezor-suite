import { useSelector } from 'react-redux';

import {
    type StakingDeviceRootState,
    selectHasDeviceStakingWarningBySymbol,
} from '@suite-common/earn-staking';
import { ZeroApyBadge } from '@suite-native/accounts';
import { AssetYieldRateBadge } from '@suite-native/earn';
import { type NetworkSymbol } from '@trezor/network-module-types';

type WalletAssetListItemEarnBadgeProps = {
    networkSymbol: NetworkSymbol;
    contractAddress?: string;
    tokenSymbol?: string | null;
    tokenDecimals?: number;
};

export const WalletAssetListItemEarnBadge = ({
    networkSymbol,
    contractAddress,
    tokenSymbol,
    tokenDecimals,
}: WalletAssetListItemEarnBadgeProps) => {
    const hasOutdatedStakingProvider = useSelector(
        (state: StakingDeviceRootState) =>
            contractAddress === undefined &&
            selectHasDeviceStakingWarningBySymbol(state, networkSymbol, 'outdated-provider'),
    );

    if (hasOutdatedStakingProvider) {
        return <ZeroApyBadge />;
    }

    return (
        <AssetYieldRateBadge
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            tokenSymbol={tokenSymbol}
            tokenDecimals={tokenDecimals}
        />
    );
};
