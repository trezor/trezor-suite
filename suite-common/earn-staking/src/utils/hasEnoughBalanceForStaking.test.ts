import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';

import { hasEnoughBalanceForStaking } from './hasEnoughBalanceForStaking';

// The mocked product takes 0.1 ETH at the least and 0.11 ETH with what stays around the stake.
const { limits } = mockStakingProductDescriptor();

describe('hasEnoughBalanceForStaking', () => {
    it('takes the minimum stake with what must stay around it, not the minimum stake alone', () => {
        expect(hasEnoughBalanceForStaking({ availableBalance: '110000000000000000', limits })).toBe(
            true,
        );
        expect(hasEnoughBalanceForStaking({ availableBalance: '105000000000000000', limits })).toBe(
            false,
        );
    });

    it('is met by any balance where the product asks for nothing around the stake', () => {
        const noLimits = { ...limits, minBalanceForStaking: stakingAmountSchema.parse('0') };

        expect(hasEnoughBalanceForStaking({ availableBalance: '0', limits: noLimits })).toBe(true);
    });
});
