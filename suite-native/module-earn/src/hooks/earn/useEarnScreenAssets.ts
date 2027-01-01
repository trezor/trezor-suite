import { useSelector } from 'react-redux';

import { useEarnAssets } from '@suite-common/earn';
import { useRefreshStakingProductInfo } from '@suite-common/earn-staking';
import { selectAreTestnetsEnabled } from '@suite-native/settings';

import { useMessageSystemEarnDashboard } from './useMessageSystemEarnDashboard';

export const useEarnScreenAssets = () => {
    useRefreshStakingProductInfo();

    const areTestnetsEnabled = useSelector(selectAreTestnetsEnabled);
    const { isDisabled: isStakingDisabled } = useMessageSystemEarnDashboard('staking');
    const { isDisabled: isYieldDisabled } = useMessageSystemEarnDashboard('yield');

    return {
        ...useEarnAssets({
            areTestnetsEnabled,
            isStakingHidden: isStakingDisabled,
            isYieldHidden: isYieldDisabled,
        }),
        isStakingDisabled,
        isYieldDisabled,
    };
};
