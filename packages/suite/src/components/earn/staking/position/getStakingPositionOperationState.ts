import {
    type ResolvedStakingProductAccess,
    type StakingOperationAvailability,
    getStakingOperationAvailability,
} from '@suite-common/earn-staking';
import { type StakingOperation, type StakingPosition } from '@suite-common/earn-staking-common';

export type StakingPositionOperationState = {
    availability: StakingOperationAvailability;
    /** Withheld below the minimum firmware: the control stays enabled and asks for the update. */
    isFirmwareOutdated: boolean;
    isDisabled: boolean;
};

type GetStakingPositionOperationStateParams = {
    position: StakingPosition | null;
    access: ResolvedStakingProductAccess;
    operation: StakingOperation;
};

export const getStakingPositionOperationState = ({
    position,
    access,
    operation,
}: GetStakingPositionOperationStateParams): StakingPositionOperationState => {
    const availability = getStakingOperationAvailability({ position, access, operation });
    const isFirmwareOutdated = access.disabled[operation]?.kind === 'firmware';
    const isDisabled =
        availability === 'unavailable' || (availability === 'withheld' && !isFirmwareOutdated);

    return { availability, isFirmwareOutdated, isDisabled };
};
