import {
    type StakingPosition,
    stakingAmountSchema,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';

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

const ratedTarget = (address: string, rate: number | null) => ({
    address,
    providerId: everstake,
    rate,
    saturation: null,
});

/** A product that rates no target, as the Ethereum pool, at the given rate. */
const productRate = (rate: number | null) => mockStakingProductInfo({ rate, targets: [] });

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

        expect(
            getStakingPositionYearlyRewards({ position, productInfo: productRate(4) })?.amount,
        ).toBe('120000000000000000');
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

        expect(
            getStakingPositionYearlyRewards({ position, productInfo: productRate(7) })?.amount,
        ).toBe('280000000');
    });

    it('rates a Cardano delegation on the balance delegated to its pool, at the rate of the pool', () => {
        const position = mockStakingPosition({
            balances: { ...ZERO_BALANCES, staked: amount('100000000'), rewards: amount('500000') },
            targets: [target('100000000', 'pool1')],
        });
        const productInfo = mockStakingProductInfo({
            rate: 3,
            targets: [ratedTarget('pool1', 2.5)],
        });

        expect(getStakingPositionYearlyRewards({ position, productInfo })?.amount).toBe('2500000');
    });

    it('gives a Cardano key without a pool no rewards', () => {
        const position = mockStakingPosition({
            balances: { ...ZERO_BALANCES, staked: amount('100000000') },
            targets: [],
        });

        expect(
            getStakingPositionYearlyRewards({ position, productInfo: productRate(2.5) })?.amount,
        ).toBe('0');
    });

    it('rates Tron votes each at the rate of their representative, leaving unallocated voting power and the claimable reward out', () => {
        const position = mockStakingPosition({
            balances: {
                ...ZERO_BALANCES,
                staked: amount('100000000'),
                withdrawable: amount('20000000'),
                rewards: amount('3000000'),
            },
            targets: [target('50000000', 'sr1'), target('50000000', 'sr2')],
        });
        const productInfo = mockStakingProductInfo({
            rate: null,
            targets: [ratedTarget('sr1', 4), ratedTarget('sr2', 2)],
        });

        expect(getStakingPositionYearlyRewards({ position, productInfo })?.amount).toBe('3000000');
    });

    it('leaves the votes for a representative without a rate out of the estimate', () => {
        const position = mockStakingPosition({
            balances: { ...ZERO_BALANCES, staked: amount('100000000') },
            targets: [target('50000000', 'sr1'), target('50000000', 'sr-outside')],
        });
        const productInfo = mockStakingProductInfo({
            rate: null,
            targets: [ratedTarget('sr1', 4), ratedTarget('sr2', null)],
        });

        expect(getStakingPositionYearlyRewards({ position, productInfo })).toEqual({
            amount: '2000000',
            // So the estimate can say it covers only the rated half of the votes.
            unratedAmount: '50000000',
        });
    });

    it('cannot estimate rewards when all votes are outside the rated representatives', () => {
        const position = mockStakingPosition({
            balances: { ...ZERO_BALANCES, staked: amount('3000000') },
            targets: [target('3000000', 'sr-outside')],
        });
        const productInfo = mockStakingProductInfo({
            rate: 4,
            targets: [ratedTarget('sr1', 4)],
        });

        expect(getStakingPositionYearlyRewards({ position, productInfo })).toBeNull();
    });

    it('leaves nothing out where the product rates no target and its rate covers the stake', () => {
        const position = mockStakingPosition({
            balances: { ...ZERO_BALANCES, staked: amount('100000000') },
            targets: [target('100000000', 'pool-outside')],
        });

        expect(
            getStakingPositionYearlyRewards({ position, productInfo: productRate(4) })
                ?.unratedAmount,
        ).toBe('0');
    });

    it('has no estimate without a rate', () => {
        const position = mockStakingPosition({ targets: [target('1000')] });

        expect(getStakingPositionYearlyRewards({ position, productInfo: null })).toBeNull();
        expect(
            getStakingPositionYearlyRewards({ position, productInfo: productRate(null) }),
        ).toBeNull();
    });
});
