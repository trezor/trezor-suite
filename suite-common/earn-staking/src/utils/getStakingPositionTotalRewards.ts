import {
    type StakingAmount,
    type StakingPosition,
    type StakingProductDescriptor,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';

export type StakingPositionTotalRewards =
    | { kind: 'claimable' | 'compounded'; amount: StakingAmount }
    | { kind: 'lifetime'; amount: StakingAmount }
    | { kind: 'loading' }
    | { kind: 'unavailable' };

export type StakingLifetimeRewardsQuery = {
    amount: string | undefined;
    isLoading: boolean;
};

export type GetStakingPositionTotalRewardsParams = {
    descriptor: Pick<StakingProductDescriptor, 'rewardsKind' | 'isCountedInAccountTotals'>;
    position: StakingPosition;
    lifetimeRewards: StakingLifetimeRewardsQuery;
};

type TotalRewardsDescriptor = GetStakingPositionTotalRewardsParams['descriptor'];

export const isLifetimeStakingRewardsTotal = (descriptor: TotalRewardsDescriptor): boolean =>
    descriptor.rewardsKind === 'expected' && descriptor.isCountedInAccountTotals;

// Compounded and claimable rewards are on the position: restaked into the stake or waiting for a
// claim. Expected rewards are paid into the stake without being reported, so the position holds
// only an estimate; their total is the account's lifetime figure from outside the chain, which
// belongs to the counted position alone. A zero is a known zero either way, and a figure that
// cannot be told is said so, so every client renders the total alike.
export const getStakingPositionTotalRewards = ({
    descriptor,
    position,
    lifetimeRewards,
}: GetStakingPositionTotalRewardsParams): StakingPositionTotalRewards => {
    if (descriptor.rewardsKind !== 'expected') {
        return { kind: descriptor.rewardsKind, amount: position.balances.rewards };
    }

    if (!isLifetimeStakingRewardsTotal(descriptor)) {
        return { kind: 'unavailable' };
    }

    if (lifetimeRewards.amount === undefined) {
        return { kind: lifetimeRewards.isLoading ? 'loading' : 'unavailable' };
    }

    const result = stakingAmountSchema.safeParse(lifetimeRewards.amount);

    if (result.success) {
        return { kind: 'lifetime', amount: result.data };
    }

    return { kind: 'unavailable' };
};
