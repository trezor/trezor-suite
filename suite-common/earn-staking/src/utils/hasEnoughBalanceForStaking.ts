import type { StakingProductLimits } from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

export type HasEnoughBalanceForStakingParams = {
    availableBalance: string;
    limits: StakingProductLimits;
};

// Whether an account can start or add a stake: a stake takes the product's minimum and what must
// stay around it, as the rent of a Solana stake account, the withdrawal minimum of the Ethereum
// pool or the reserve a Tron stake leaves for its vote, which the product sums into one limit. Every offer of a stake
// reads this one rule; the exact fee and rent are checked as the transaction is composed.
export const hasEnoughBalanceForStaking = ({
    availableBalance,
    limits,
}: HasEnoughBalanceForStakingParams): boolean =>
    new BigNumber(availableBalance).gte(limits.minBalanceForStaking);
