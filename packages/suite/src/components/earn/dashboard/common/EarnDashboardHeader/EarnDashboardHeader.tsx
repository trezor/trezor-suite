import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectEarnPositionsCount } from '@suite-common/earn';
import { useYieldOpportunities } from '@suite-common/wallet-core';
import { Grid } from '@trezor/components';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EarnBalanceBreakdown } from './EarnBalanceBreakdown';
import { EarnBalanceCard } from './EarnBalanceCard';

export const EarnDashboardHeader = () => {
    const { isBelowLaptop } = useLayoutSize();

    const { yieldOpportunities } = useYieldOpportunities();

    const earnPositionsCount = useSelector(state =>
        selectEarnPositionsCount(state, yieldOpportunities, selectSelectedDeviceKey(state)),
    );

    if (earnPositionsCount === 0) return null;

    const columns = isBelowLaptop ? 1 : 2;

    return (
        <Grid columns={columns} gap={16}>
            <EarnBalanceCard positionsCount={earnPositionsCount} />
            <EarnBalanceBreakdown />
        </Grid>
    );
};
