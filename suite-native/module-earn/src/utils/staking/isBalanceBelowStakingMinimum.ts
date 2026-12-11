import { hasEnoughBalanceForStaking } from '@suite-common/earn-staking';
import { type StakingProductLimits } from '@suite-common/earn-staking-common';

export type IsBalanceBelowStakingMinimumParams = {
    availableBalance: string;
    limits: StakingProductLimits | null;
};

// The minimum balance of desktop: the minimum stake with the reserve for later network fees. The fee
// buffer is what a max stake keeps, 5 TRX on Tron, too much to ask before a first stake.
export const isBalanceBelowStakingMinimum = ({
    availableBalance,
    limits,
}: IsBalanceBelowStakingMinimumParams): boolean =>
    limits !== null && !hasEnoughBalanceForStaking({ availableBalance, limits });
