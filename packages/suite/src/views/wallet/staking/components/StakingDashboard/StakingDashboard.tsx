import { useRefreshStakingProductInfo } from '@suite-common/earn-staking';
import { type NetworkType } from '@suite-common/wallet-config';

import { StakingFooter } from './components/StakingFooter';

type StakingDashboardProps = {
    networkType: NetworkType;
    dashboard: React.ReactElement;
};

export const StakingDashboard = ({ networkType, dashboard }: StakingDashboardProps) => {
    useRefreshStakingProductInfo();

    return (
        <>
            {dashboard}
            <StakingFooter networkType={networkType} />
        </>
    );
};
