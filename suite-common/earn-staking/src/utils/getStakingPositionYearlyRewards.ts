import {
    type StakingAmount,
    type StakingPosition,
    type StakingProductInfo,
    getStakingPositionRate,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

export type StakingPositionYearlyRewards = {
    amount: StakingAmount;
    unratedAmount: StakingAmount;
};

export type GetStakingPositionYearlyRewardsParams = {
    position: StakingPosition;
    productInfo: StakingProductInfo | null;
};

// A year on what earns: each target at its own rate, and what waits to join them at the position's
// rate. A target the product does not rate, as a Tron representative outside the offered ones,
// earns an unknown amount, which the estimate leaves out; where the product rates no target at all,
// as an Ethereum pool, its rate stands for the whole stake. Stake on no target, such as unallocated
// Tron votes or a Cardano key without a pool, earns nothing, and neither does an unstaking or
// withdrawable amount.
export const getStakingPositionYearlyRewards = ({
    position,
    productInfo,
}: GetStakingPositionYearlyRewardsParams): StakingPositionYearlyRewards | null => {
    const rate = getStakingPositionRate({ position, productInfo });

    if (productInfo === null || rate === null) {
        return null;
    }

    const targets = position.targets.map(({ address, amount }) => ({
        amount: new BigNumber(amount),
        rate: productInfo.targets.find(target => target.address === address)?.rate ?? null,
    }));
    const isAnyTargetRated = targets.some(target => target.rate !== null);

    const yearlyRewards = BigNumber.sum(
        new BigNumber(position.balances.pending).times(rate),
        ...targets.map(target => target.amount.times(isAnyTargetRated ? (target.rate ?? 0) : rate)),
    ).div(100);

    const unratedAmount = isAnyTargetRated
        ? BigNumber.sum(0, ...targets.filter(target => target.rate === null).map(t => t.amount))
        : new BigNumber(0);

    return {
        amount: stakingAmountSchema.parse(
            yearlyRewards.integerValue(BigNumber.ROUND_DOWN).toFixed(0),
        ),
        unratedAmount: stakingAmountSchema.parse(unratedAmount.toFixed(0)),
    };
};
