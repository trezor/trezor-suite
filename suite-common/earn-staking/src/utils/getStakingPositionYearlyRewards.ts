import {
    type StakingAmount,
    type StakingPosition,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

export type GetStakingPositionYearlyRewardsParams = {
    position: StakingPosition;
    rate: number | null;
};

// A year at the rate on what earns it: the stake on the position's targets and what waits to join
// them. Stake on no target, such as unallocated Tron votes or a Cardano key without a pool, earns
// nothing, and neither does an unstaking or withdrawable amount.
export const getStakingPositionYearlyRewards = ({
    position,
    rate,
}: GetStakingPositionYearlyRewardsParams): StakingAmount | null => {
    if (rate === null) {
        return null;
    }

    const earningAmount = BigNumber.sum(
        position.balances.pending,
        ...position.targets.map(({ amount }) => amount),
    );

    return stakingAmountSchema.parse(
        earningAmount.times(rate).div(100).integerValue(BigNumber.ROUND_DOWN).toFixed(0),
    );
};
