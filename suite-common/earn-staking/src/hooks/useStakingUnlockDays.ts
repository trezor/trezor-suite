import { type StakingPosition, type StakingProductId } from '@suite-common/earn-staking-common';

import { useStakingDaysUntil } from './useStakingDaysUntil';
import { useStakingPeriods } from './useStakingPeriods';

// A dated unlock counts down; without one the product's exit period stands in, as legacy did.
export const useStakingUnlockDays = (
    productId: StakingProductId | null,
    position: StakingPosition | null,
): number | null => {
    const { exitPeriodDays } = useStakingPeriods(productId);
    const daysUntilUnlock = useStakingDaysUntil(position?.unlocks[0]?.availableAt ?? null);

    return daysUntilUnlock ?? exitPeriodDays;
};
