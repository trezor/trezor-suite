import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';

import { isBalanceBelowStakingMinimum } from './isBalanceBelowStakingMinimum';

// 0.1 ETH minimum stake and 0.11 ETH with what stays around the stake.
const { limits } = mockStakingProductDescriptor();

describe('isBalanceBelowStakingMinimum', () => {
    it.each([
        { name: 'below the minimum', availableBalance: '10000000000000000', expected: true },
        {
            name: 'just below the threshold',
            availableBalance: '109999999999999999',
            expected: true,
        },
        { name: 'equal to the threshold', availableBalance: '110000000000000000', expected: false },
        { name: 'above the threshold', availableBalance: '200000000000000000', expected: false },
    ])('is $expected for a balance $name', ({ availableBalance, expected }) => {
        expect(isBalanceBelowStakingMinimum({ availableBalance, limits })).toBe(expected);
    });

    it('takes the minimum balance of desktop, not the minimum stake with the fee buffer', () => {
        // Tron keeps 5 TRX as the fee buffer of a max stake, but a stake needs only 1.01 TRX.
        const tronLimits = {
            ...limits,
            minStakeAmount: stakingAmountSchema.parse('1000000'),
            feeBufferBalance: stakingAmountSchema.parse('5000000'),
            minBalanceForStaking: stakingAmountSchema.parse('1010000'),
        };

        expect(
            isBalanceBelowStakingMinimum({ availableBalance: '1010000', limits: tronLimits }),
        ).toBe(false);
        expect(
            isBalanceBelowStakingMinimum({ availableBalance: '1009999', limits: tronLimits }),
        ).toBe(true);
    });

    it('is false without a product to stake into', () => {
        expect(isBalanceBelowStakingMinimum({ availableBalance: '0', limits: null })).toBe(false);
    });
});
