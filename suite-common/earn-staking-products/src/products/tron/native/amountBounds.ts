import {
    type GetAmountBoundsParams,
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
    type StakingAmountBounds,
    type StakingOptionValue,
    type StakingPosition,
    type StakingProductLimits,
    TRON_RESOURCES,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';

import { getTronMaxStakeAmount, isTronResource, isTronUnstakeLimitReached } from './utils';
import {
    NO_STAKING_AMOUNT_BOUNDS,
    SMALLEST_STAKING_AMOUNT,
    ZERO_STAKING_AMOUNT,
    sumStakingAmounts,
} from '../../../utils/stakingAmounts';

type GetUnstakeableAmountParams = {
    position: StakingPosition | null;
    resource: StakingOptionValue | undefined;
};

// The frozen amounts already exclude delegated TRX, which must be undelegated before unstaking.
const getUnstakeableAmount = ({
    position,
    resource,
}: GetUnstakeableAmountParams): StakingAmount => {
    if (position?.details?.kind !== 'tron-staking') {
        return ZERO_STAKING_AMOUNT;
    }

    const { frozen } = position.details;

    if (resource === undefined) {
        return sumStakingAmounts(TRON_RESOURCES.map(tronResource => frozen[tronResource]));
    }

    if (isTronResource(resource)) {
        return frozen[resource];
    }

    return ZERO_STAKING_AMOUNT;
};

const getExactBounds = (amount: StakingAmount | undefined): StakingAmountBounds => {
    const exactAmount = amount ?? ZERO_STAKING_AMOUNT;

    return { min: exactAmount, max: exactAmount };
};

export type GetTronNativeProductAmountBoundsParams = GetAmountBoundsParams & {
    limits: StakingProductLimits;
};

export const getTronNativeProductAmountBounds = ({
    account,
    position,
    operation,
    options,
    limits,
}: GetTronNativeProductAmountBoundsParams): StakingAmountBounds => {
    const isIndependentOfPosition = operation === 'stake' || operation === 'redelegate';

    if (!isIndependentOfPosition && !position?.operations.includes(operation)) {
        return NO_STAKING_AMOUNT_BOUNDS;
    }

    switch (operation) {
        case 'stake':
            return {
                min: limits.minStakeAmount,
                max: getTronMaxStakeAmount({ availableBalance: account.availableBalance, limits }),
            };
        case 'unstake':
            // Nothing unstakes while the most the chain holds are unlocking, whatever is frozen.
            if (isTronUnstakeLimitReached(position)) return NO_STAKING_AMOUNT_BOUNDS;

            return {
                min: SMALLEST_STAKING_AMOUNT,
                max: getUnstakeableAmount({ position, resource: options.resource }),
            };
        case 'vote':
            return {
                min: ZERO_STAKING_AMOUNT,
                max:
                    position?.details?.kind === 'tron-staking'
                        ? position.details.votingPower
                        : ZERO_STAKING_AMOUNT,
            };
        case 'withdraw':
            return getExactBounds(position?.balances.withdrawable);
        case 'claim':
            return getExactBounds(position?.balances.rewards);
        case 'redelegate':
            throw new StakingAdapterError(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
