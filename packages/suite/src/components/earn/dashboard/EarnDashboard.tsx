import { useRefreshStakingProductInfo } from '@suite-common/earn-staking';
import { Column } from '@trezor/components';

import { useMessageSystemEarnDashboard } from '#src/hooks/suite/useMessageSystemEarnDashboard';

import { EarnDashboardDisabledSection } from './common/EarnDashboardDisabledSection';
import { EarnDashboardHeader } from './common/EarnDashboardHeader/EarnDashboardHeader';
import { EarnStakingOpportunities } from './staking/EarnStakingOpportunities';
import { useReportEarnDashboardReadyEvent } from './useReportEarnDashboardReadyEvent';
import { EarnYieldOpportunities } from './yield/EarnYieldOpportunities';

export const EarnDashboard = () => {
    useRefreshStakingProductInfo();

    const stakingDashboard = useMessageSystemEarnDashboard('staking');
    const yieldDashboard = useMessageSystemEarnDashboard('yield');

    const { onStakingReady, onYieldReady } = useReportEarnDashboardReadyEvent({
        isStakingDisabled: stakingDashboard.isDisabled,
        isYieldDisabled: yieldDashboard.isDisabled,
    });

    return (
        <Column gap={48}>
            <EarnDashboardHeader />

            {stakingDashboard.isDisabled ? (
                <EarnDashboardDisabledSection type="staking" />
            ) : (
                <EarnStakingOpportunities onReady={onStakingReady} />
            )}

            {yieldDashboard.isDisabled ? (
                <EarnDashboardDisabledSection type="yield" />
            ) : (
                <EarnYieldOpportunities onReady={onYieldReady} />
            )}
        </Column>
    );
};
