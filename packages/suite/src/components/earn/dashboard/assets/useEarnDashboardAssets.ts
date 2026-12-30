import { useEarnAssets } from '@suite-common/earn';
import { useRefreshStakingProductInfo } from '@suite-common/earn-staking';

import { useMessageSystemEarnDashboard } from '#src/hooks/suite/useMessageSystemEarnDashboard';

export const useEarnDashboardAssets = () => {
    useRefreshStakingProductInfo();

    const { isDisabled: isStakingHidden } = useMessageSystemEarnDashboard('staking');
    const { isDisabled: isYieldHidden } = useMessageSystemEarnDashboard('yield');

    return useEarnAssets({ areTestnetsEnabled: false, isStakingHidden, isYieldHidden });
};
