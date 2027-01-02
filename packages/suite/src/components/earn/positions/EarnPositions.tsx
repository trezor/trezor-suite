import { useSelector } from 'react-redux';

import { selectIsRegionRestricted } from '@suite/regions';
import {
    selectDeviceStakingPositionsCount,
    useRefreshStakingProductInfo,
} from '@suite-common/earn-staking';
import {
    type EarnListRootState,
    selectHasRunningDiscovery,
    selectYieldPositionsCount,
    useYieldOpportunities,
} from '@suite-common/wallet-core';
import { Column } from '@trezor/components';

import { EarnPositionsEmptyState } from './EarnPositionsEmptyState';
import { EarnPositionsFeedback } from './EarnPositionsFeedback';
import { RestrictedEarnHeader } from './RestrictedEarnHeader';
import { StakingPositions } from './staking/StakingPositions';
import { YieldPositions } from './yield/YieldPositions';

export const EarnPositions = () => {
    useRefreshStakingProductInfo();
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    const { yieldOpportunities, isLoading, isError } = useYieldOpportunities();

    const stakingPositionsCount = useSelector(selectDeviceStakingPositionsCount);

    const yieldPositionsCount = useSelector((state: EarnListRootState) =>
        selectYieldPositionsCount(state, yieldOpportunities),
    );

    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

    const hasPositions = stakingPositionsCount > 0 || yieldPositionsCount > 0;
    const isEmpty = !hasPositions && !isLoading && !isError && !isDiscoveryRunning;

    return (
        <Column alignItems="center">
            <Column width="100%" maxWidth={800} gap={32}>
                {isRegionRestricted && <RestrictedEarnHeader />}
                {isEmpty ? (
                    <EarnPositionsEmptyState />
                ) : (
                    <>
                        <StakingPositions />
                        <YieldPositions />
                        {hasPositions && !isRegionRestricted && <EarnPositionsFeedback />}
                    </>
                )}
            </Column>
        </Column>
    );
};
