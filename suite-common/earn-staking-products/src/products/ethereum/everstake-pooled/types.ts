import { String, Unknown, minLength, object, record } from '@evolu/common';

import { StakingAmount } from '@suite-common/earn-staking-common';

// The pool comes from the account's Ethereum backend and may carry more fields than the ones read.
export const EverstakePool = object(
    {
        name: minLength(1)(String),
        autocompoundBalance: StakingAmount,
        pendingBalance: StakingAmount,
        pendingDepositedBalance: StakingAmount,
        withdrawTotalAmount: StakingAmount,
        claimableAmount: StakingAmount,
        restakedReward: StakingAmount,
    },
    record(String, Unknown),
);

export type EverstakePool = typeof EverstakePool.Output;
