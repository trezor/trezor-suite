import type { StakingPosition, StakingPositionBalances } from '@suite-common/earn-staking-common';

import { isPositiveStakingAmount } from './stakingAmounts';

export type GetStakingPositionStatusParams = {
    balances: StakingPositionBalances;
    /** A stake transaction the backend has not reported in the balances yet. */
    isStakePending?: boolean;
};

// The balances tell the status; a stake that is still confirming activates a position whose
// balances say nothing yet, so a first stake shows as in progress before the backend reports it.
export const getStakingPositionStatus = ({
    balances,
    isStakePending = false,
}: GetStakingPositionStatusParams): StakingPosition['status'] => {
    const { staked, pending, unstaking, withdrawable } = balances;

    if (isPositiveStakingAmount(staked)) {
        return 'active';
    }

    if (isPositiveStakingAmount(pending)) {
        return 'activating';
    }

    if (isPositiveStakingAmount(unstaking) || isPositiveStakingAmount(withdrawable)) {
        return 'deactivating';
    }

    if (isStakePending) {
        return 'activating';
    }

    return 'inactive';
};
