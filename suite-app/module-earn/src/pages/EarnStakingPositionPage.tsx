import { useMemo } from 'react';

import { StakingPositionDetail, StakingPositionDetailPageHeader, useLayout } from '@trezor/suite';

export const EarnStakingPositionPage = () => {
    const pageHeader = useMemo(() => <StakingPositionDetailPageHeader />, []);

    useLayout('Earn', pageHeader);

    return <StakingPositionDetail />;
};
