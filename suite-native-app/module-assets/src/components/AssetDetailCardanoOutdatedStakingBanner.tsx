import { useSelector } from 'react-redux';

import { type StakingDeviceRootState } from '@suite-common/earn-staking';
import { getNetworkType } from '@suite-common/wallet-config';
import {
    CardanoOutdatedStakingBanner,
    selectOutdatedStakingProviderExtent,
} from '@suite-native/earn';
import { type NetworkSymbol } from '@trezor/network-module-types';

type AssetDetailCardanoOutdatedStakingBannerProps = {
    networkSymbol: NetworkSymbol;
};

export const AssetDetailCardanoOutdatedStakingBanner = ({
    networkSymbol,
}: AssetDetailCardanoOutdatedStakingBannerProps) => {
    const outdatedStakingProviderExtent = useSelector((state: StakingDeviceRootState) =>
        selectOutdatedStakingProviderExtent(state, networkSymbol),
    );

    if (getNetworkType(networkSymbol) !== 'cardano' || outdatedStakingProviderExtent === 'none') {
        return null;
    }

    return <CardanoOutdatedStakingBanner isPartial={outdatedStakingProviderExtent === 'some'} />;
};
