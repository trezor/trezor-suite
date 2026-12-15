import { selectEarnPositionsCount } from '@suite-common/earn';
import { type DeviceKey } from '@suite-common/suite-types';
import { useYieldOpportunities } from '@suite-common/wallet-core';
import { Grid } from '@trezor/components';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnBalanceBreakdown } from './EarnBalanceBreakdown';
import { EarnBalanceCard } from './EarnBalanceCard';

type EarnDashboardHeaderProps = {
    deviceKey: DeviceKey | undefined;
};

export const EarnDashboardHeader = ({ deviceKey }: EarnDashboardHeaderProps) => {
    const { isBelowLaptop } = useLayoutSize();

    const { yieldOpportunities } = useYieldOpportunities();

    const earnPositionsCount = useSelector(state =>
        selectEarnPositionsCount(state, yieldOpportunities, deviceKey),
    );

    if (earnPositionsCount === 0) return null;

    const columns = isBelowLaptop ? 1 : 2;

    return (
        <Grid columns={columns} gap={16}>
            <EarnBalanceCard deviceKey={deviceKey} positionsCount={earnPositionsCount} />
            <EarnBalanceBreakdown deviceKey={deviceKey} />
        </Grid>
    );
};
