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

    // Solana-shaped limits: a 1 SOL stake, a 0.005 SOL fee buffer and 0.02 SOL kept for later fees.
    // The minimum stake plus the fee buffer, the rule the mobile gate used to read, falls short.
    it.each([
        { name: 'the minimum stake plus the fee buffer', balance: '1005000000', expected: false },
        { name: 'one lamport below the threshold', balance: '1019999999', expected: false },
        { name: 'the threshold', balance: '1020000000', expected: true },
    ])('is $expected at $name', ({ balance, expected }) => {
        const solanaLimits = {
            ...limits,
            minStakeAmount: stakingAmountSchema.parse('1000000000'),
            feeBufferBalance: stakingAmountSchema.parse('5000000'),
            minWithdrawalAmount: stakingAmountSchema.parse('20000000'),
            minBalanceForStaking: stakingAmountSchema.parse('1020000000'),
        };

        expect(
            hasEnoughBalanceForStaking({ availableBalance: balance, limits: solanaLimits }),
        ).toBe(expected);
    });

    it('is met by any balance where the product asks for nothing around the stake', () => {
        const noLimits = { ...limits, minBalanceForStaking: stakingAmountSchema.parse('0') };

        expect(hasEnoughBalanceForStaking({ availableBalance: '0', limits: noLimits })).toBe(true);
    });
});
