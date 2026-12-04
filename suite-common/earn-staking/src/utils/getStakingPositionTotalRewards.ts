import {
    type StakingAmount,
    type StakingPosition,
    type StakingProductDescriptor,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';

export type GetStakingPositionTotalRewardsParams = {
    descriptor: Pick<StakingProductDescriptor, 'rewardsKind' | 'isCountedInAccountTotals'>;
    position: StakingPosition;
    lifetimeRewards: string | undefined;
};

// Compounded and claimable rewards are on the position: restaked into the stake or waiting for a
// claim. Expected rewards are paid into the stake without being reported, so the position holds
// only an estimate; their total is the account's lifetime figure from outside the chain, which
// belongs to the counted position alone.
export const getStakingPositionTotalRewards = ({
    descriptor,
    position,
    lifetimeRewards,
}: GetStakingPositionTotalRewardsParams): StakingAmount | null => {
    if (descriptor.rewardsKind !== 'expected') {
        return position.balances.rewards;
    }

    if (!descriptor.isCountedInAccountTotals || lifetimeRewards === undefined) {
        return null;
    }

    const result = stakingAmountSchema.safeParse(lifetimeRewards);

    return result.success ? result.data : null;
};
