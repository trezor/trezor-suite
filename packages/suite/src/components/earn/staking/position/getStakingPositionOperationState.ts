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

// Without a position the product's access alone decides, since a first stake has no position
// to offer it.
const getAvailability = ({
    position,
    access,
    operation,
}: GetStakingPositionOperationStateParams): StakingOperationAvailability => {
    if (position !== null) {
        return getStakingOperationAvailability({ position, access, operation });
    }

    if (access.operations.includes(operation)) {
        return 'available';
    }

    return access.disabled[operation] === undefined ? 'unavailable' : 'withheld';
};

export const getStakingPositionOperationState = ({
    position,
    access,
    operation,
}: GetStakingPositionOperationStateParams): StakingPositionOperationState => {
    const availability = getAvailability({ position, access, operation });
    const isFirmwareOutdated = access.disabled[operation]?.kind === 'firmware';
    const isDisabled =
        availability === 'unavailable' || (availability === 'withheld' && !isFirmwareOutdated);

    return { availability, isFirmwareOutdated, isDisabled };
};
