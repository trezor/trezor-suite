import {
    type StakingAmount,
    type StakingProductLimits,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

export type GetStakingMinimumBalanceParams = {
    limits: StakingProductLimits;
};

export type StakingMinimumBalance = {
    minimumBalance: StakingAmount;
    minimumStake: StakingAmount;
    feeReserve: StakingAmount;
};

export const getStakingMinimumBalance = ({
    limits,
}: GetStakingMinimumBalanceParams): StakingMinimumBalance => ({
    minimumBalance: limits.minBalanceForStaking,
    minimumStake: limits.minStakeAmount,
    feeReserve: stakingAmountSchema.parse(
        BigNumber.max(
            new BigNumber(limits.minBalanceForStaking).minus(limits.minStakeAmount),
            0,
        ).toFixed(),
    ),
});
