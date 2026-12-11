import { stakingProductLimitsSchema } from '@suite-common/earn-staking-common';

import { getMaxStakeAmount, getMaxStakeAmountAfterFee } from './getMaxStakeAmount';

const limits = stakingProductLimitsSchema.parse({
    minStakeAmount: '10',
    maxStakeAmount: '1000',
    minWithdrawalAmount: '20',
    feeBufferBalance: '5',
    minBalanceForStaking: '30',
    minStakeAmountForDashboard: '10',
    registrationDeposit: '0',
});

describe('getMaxStakeAmount', () => {
    it.each([
        { name: 'nothing from an empty balance', balance: '0', expected: '0' },
        { name: 'nothing from a balance below the fee buffer', balance: '3', expected: '0' },
        { name: 'all but the fee buffer from a small balance', balance: '20', expected: '15' },
        {
            name: 'all but the fee buffer up to the minimum staking balance',
            balance: '35',
            expected: '30',
        },
        {
            name: 'all but the withdrawal reserve above the minimum staking balance',
            balance: '36',
            expected: '16',
        },
        { name: 'no more than the product maximum', balance: '5000', expected: '1000' },
    ])('stakes $name', ({ balance, expected }) => {
        expect(getMaxStakeAmount(balance, limits)).toBe(expected);
    });
});

describe('getMaxStakeAmountAfterFee', () => {
    it.each([
        {
            name: 'all but the fee and the withdrawal reserve',
            availableBalance: '150',
            fee: '10',
            expected: '120',
        },
        {
            name: 'the minimum stake at the minimum staking balance the fee leaves',
            availableBalance: '40',
            fee: '10',
            expected: '10',
        },
        {
            name: 'the minimum stake when the fee leaves less than the minimum staking balance',
            availableBalance: '39',
            fee: '10',
            expected: '10',
        },
        {
            name: 'the minimum stake when the fee leaves exactly it',
            availableBalance: '20',
            fee: '10',
            expected: '10',
        },
        {
            name: 'nothing when the fee leaves less than the minimum stake',
            availableBalance: '19',
            fee: '10',
            expected: null,
        },
        {
            name: 'no more than the product maximum',
            availableBalance: '5000',
            fee: '10',
            expected: '1000',
        },
    ])('stakes $name', ({ availableBalance, fee, expected }) => {
        expect(getMaxStakeAmountAfterFee({ availableBalance, fee, limits })).toBe(expected);
    });
});
