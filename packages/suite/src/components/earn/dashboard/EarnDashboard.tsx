import { selectSelectedDeviceKey } from '@suite-common/device';
import { useRefreshStakingProductInfo } from '@suite-common/earn-staking';
import { Column } from '@trezor/components';

import { useMessageSystemEarnDashboard } from '#src/hooks/suite/useMessageSystemEarnDashboard';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnDashboardDisabledSection } from './common/EarnDashboardDisabledSection';
import { EarnDashboardHeader } from './common/EarnDashboardHeader/EarnDashboardHeader';
import { EarnStakingTable } from './staking/EarnStakingTable';
import { useReportEarnDashboardReadyEvent } from './useReportEarnDashboardReadyEvent';
import { EarnYieldTable } from './yield/EarnYieldTable';

export const EarnDashboard = () => {
    useRefreshStakingProductInfo();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const stakingDashboard = useMessageSystemEarnDashboard('staking');
    const yieldDashboard = useMessageSystemEarnDashboard('yield');

    const { onStakingReady, onYieldReady } = useReportEarnDashboardReadyEvent({
        isStakingDisabled: stakingDashboard.isDisabled,
        isYieldDisabled: yieldDashboard.isDisabled,
    });

    return (
        <Column gap={48}>
            <EarnDashboardHeader deviceKey={selectedDeviceKey} />

            {stakingDashboard.isDisabled ? (
                <EarnDashboardDisabledSection type="staking" />
            ) : (
                <EarnStakingTable deviceKey={selectedDeviceKey} onReady={onStakingReady} />
            )}

            {yieldDashboard.isDisabled ? (
                <EarnDashboardDisabledSection type="yield" />
            ) : (
                <EarnYieldTable deviceKey={selectedDeviceKey} onReady={onYieldReady} />
            )}
        </Column>
    );
};
