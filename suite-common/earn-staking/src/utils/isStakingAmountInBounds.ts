import type { StakingAmount, StakingAmountBounds } from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

export const isStakingAmountInBounds = (
    amount: StakingAmount | null,
    bounds: StakingAmountBounds | null,
) =>
    amount !== null &&
    bounds !== null &&
    new BigNumber(amount).gte(bounds.min) &&
    new BigNumber(amount).lte(bounds.max);
