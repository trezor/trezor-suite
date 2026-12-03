import {
    type StakingPosition,
    stakingAmountSchema,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';

import { getStakingPositionYearlyRewards } from './getStakingPositionYearlyRewards';

const amount = (value: string) => stakingAmountSchema.parse(value);
const everstake = stakingProviderIdSchema.parse('everstake');

const ZERO_BALANCES: StakingPosition['balances'] = {
    staked: amount('0'),
    pending: amount('0'),
    unstaking: amount('0'),
    withdrawable: amount('0'),
    rewards: amount('0'),
};

const target = (value: string, address = 'target') => ({
    address,
    providerId: everstake,
    amount: amount(value),
});

describe('getStakingPositionYearlyRewards', () => {
    it('rates an Ethereum pool on its restaked stake and its pending deposit, not again on the rewards inside', () => {
        const position = mockStakingPosition({
            balances: {
                ...ZERO_BALANCES,
                staked: amount('2000000000000000000'),
                pending: amount('1000000000000000000'),
                rewards: amount('100000000000000000'),
            },
            targets: [target('2000000000000000000')],
        });

        expect(getStakingPositionYearlyRewards({ position, rate: 4 })).toBe('120000000000000000');
    });

    it('rates Solana stake on its active and activating stake, without the expected epoch reward', () => {
        const position = mockStakingPosition({
            balances: {
                ...ZERO_BALANCES,
                staked: amount('3000000000'),
                pending: amount('1000000000'),
                unstaking: amount('5000000000'),
                rewards: amount('1000000'),
            },
            targets: [target('2000000000', 'vote1'), target('1000000000', 'vote2')],
        });

        expect(getStakingPositionYearlyRewards({ position, rate: 7 })).toBe('280000000');
    });

    it('rates a Cardano delegation on the balance delegated to its pool', () => {
        const position = mockStakingPosition({
            balances: { ...ZERO_BALANCES, staked: amount('100000000'), rewards: amount('500000') },
            targets: [target('100000000', 'pool1')],
        });

        expect(getStakingPositionYearlyRewards({ position, rate: 2.5 })).toBe('2500000');
    });

    it('gives a Cardano key without a pool no rewards', () => {
        const position = mockStakingPosition({
            balances: { ...ZERO_BALANCES, staked: amount('100000000') },
            targets: [],
        });

        expect(getStakingPositionYearlyRewards({ position, rate: 2.5 })).toBe('0');
    });

    it('rates Tron on its votes only, leaving unallocated voting power and the claimable reward out', () => {
        const position = mockStakingPosition({
            balances: {
                ...ZERO_BALANCES,
                staked: amount('100000000'),
                withdrawable: amount('20000000'),
                rewards: amount('3000000'),
            },
            targets: [target('40000000', 'sr1')],
        });

        expect(getStakingPositionYearlyRewards({ position, rate: 10 })).toBe('4000000');
    });

    it('rounds down to the smallest unit', () => {
        const position = mockStakingPosition({
            balances: { ...ZERO_BALANCES, staked: amount('999') },
            targets: [target('999')],
        });

        expect(getStakingPositionYearlyRewards({ position, rate: 3.08 })).toBe('30');
    });

    it('has no estimate without a rate', () => {
        const position = mockStakingPosition({ targets: [target('1000')] });

        expect(getStakingPositionYearlyRewards({ position, rate: null })).toBeNull();
    });
});
