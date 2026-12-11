import { useSelector } from 'react-redux';

import {
    type StakingDeviceRootState,
    selectHasDeviceStakingWarningBySymbol,
} from '@suite-common/earn-staking';
import { BannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

type AssetDetailOutdatedStakingProviderBannerProps = {
    networkSymbol: NetworkSymbol;
};

export const AssetDetailOutdatedStakingProviderBanner = ({
    networkSymbol,
}: AssetDetailOutdatedStakingProviderBannerProps) => {
    const hasOutdatedStakingProvider = useSelector((state: StakingDeviceRootState) =>
        selectHasDeviceStakingWarningBySymbol(state, networkSymbol, 'outdated-provider'),
    );

    if (!hasOutdatedStakingProvider) {
        return null;
    }

    return (
        <BannerFull
            intent="warning"
            title={<Translation id="earn.stakingManagementScreen.cardanoNotEarningBanner.title" />}
            description={
                <Translation id="earn.stakingManagementScreen.cardanoNotEarningBanner.description" />
            }
        />
    );
};
