import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import {
    type StakingDeviceRootState,
    selectDeviceStakingPositionsCount,
    useRefreshStakingProductInfo,
} from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type DiscoveryRootState,
    type EarnListRootState,
    selectHasRunningDiscovery,
    selectYieldPositionsCount,
    useYieldOpportunities,
} from '@suite-common/wallet-core';
import { Column } from '@trezor/components';

import { EarnPositionsEmptyState } from './EarnPositionsEmptyState';
import { EarnPositionsFeedback } from './EarnPositionsFeedback';
import { StakingPositions } from './staking/StakingPositions';
import { YieldPositions } from './yield/YieldPositions';

type EarnPositionsProps = {
    deviceKey: DeviceKey | undefined;
};

export const EarnPositions = ({ deviceKey }: EarnPositionsProps) => {
    useRefreshStakingProductInfo();

    const { yieldOpportunities, isLoading, isError } = useYieldOpportunities();

    const stakingPositionsCount = useSelector((state: StakingDeviceRootState) =>
        selectDeviceStakingPositionsCount(state, deviceKey),
    );

    const yieldPositionsCount = useSelector((state: EarnListRootState) =>
        selectYieldPositionsCount(state, yieldOpportunities, deviceKey),
    );

    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );

    const hasPositions = stakingPositionsCount > 0 || yieldPositionsCount > 0;
    const isEmpty = !hasPositions && !isLoading && !isError && !isDiscoveryRunning;

    return (
        <Column alignItems="center">
            <Column width="100%" maxWidth={800} gap={32}>
                {isEmpty ? (
                    <EarnPositionsEmptyState />
                ) : (
                    <>
                        <StakingPositions deviceKey={deviceKey} />
                        <YieldPositions deviceKey={deviceKey} />
                        {hasPositions && <EarnPositionsFeedback deviceKey={deviceKey} />}
                    </>
                )}
            </Column>
        </Column>
    );
};
