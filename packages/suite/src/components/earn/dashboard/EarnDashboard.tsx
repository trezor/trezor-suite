import { Column } from '@trezor/components';

import { useMessageSystemEarnDashboard } from '#src/hooks/suite/useMessageSystemEarnDashboard';

import { EarnAssetsSection } from './assets/EarnAssetsSection';
import { EarnOverview } from './assets/EarnOverview';
import { EarnDashboardDisabledSection } from './common/EarnDashboardDisabledSection';

export const EarnDashboard = () => {
    const stakingDashboard = useMessageSystemEarnDashboard('staking');
    const yieldDashboard = useMessageSystemEarnDashboard('yield');

    return (
        <Column gap={48}>
            <EarnOverview />
            <EarnAssetsSection />
            {stakingDashboard.isDisabled && <EarnDashboardDisabledSection type="staking" />}
            {yieldDashboard.isDisabled && <EarnDashboardDisabledSection type="yield" />}
        </Column>
    );
};
