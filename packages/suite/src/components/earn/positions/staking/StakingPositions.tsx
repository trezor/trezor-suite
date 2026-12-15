import { useSelector } from 'react-redux';

import {
    type StakingDeviceRootState,
    type StakingPositionEntry,
    selectDeviceStakingPositionEntries,
} from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';

import { EarnPositionsList } from '../EarnPositionsList';
import { StakingPositionCard } from './StakingPositionCard';

type StakingPositionsProps = {
    deviceKey: DeviceKey | undefined;
};

export const StakingPositions = ({ deviceKey }: StakingPositionsProps) => {
    const positionEntries = useSelector((state: StakingDeviceRootState) =>
        selectDeviceStakingPositionEntries(state, deviceKey),
    );

    const render = ({ position, descriptor, accountKey }: StakingPositionEntry) => (
        <StakingPositionCard
            key={`${accountKey}-${descriptor.id}`}
            position={position}
            descriptor={descriptor}
            accountKey={accountKey}
        />
    );

    if (positionEntries.length === 0) {
        return null;
    }

    return (
        <EarnPositionsList
            translationId="TR_EARN_STAKING"
            items={positionEntries}
            render={render}
        />
    );
};
