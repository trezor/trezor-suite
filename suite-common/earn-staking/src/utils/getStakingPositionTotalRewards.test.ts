import { type StakingPosition, stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';

import {
    getStakingPositionTotalRewards,
    isLifetimeStakingRewardsTotal,
} from './getStakingPositionTotalRewards';

const amount = (value: string) => stakingAmountSchema.parse(value);

const positionWithRewards = (rewards: string): StakingPosition =>
    mockStakingPosition({
        balances: { ...mockStakingPosition().balances, rewards: amount(rewards) },
    });

const expectedProduct = { rewardsKind: 'expected' as const, isCountedInAccountTotals: true };
const settled = (lifetime: string | undefined) => ({ amount: lifetime, isLoading: false });

describe('getStakingPositionTotalRewards', () => {
    it.each(['compounded', 'claimable'] as const)(
        'reads %s rewards from the position, whatever the lifetime figure',
        rewardsKind => {
            expect(
                getStakingPositionTotalRewards({
                    descriptor: { rewardsKind, isCountedInAccountTotals: true },
                    position: positionWithRewards('3000000'),
                    lifetimeRewards: settled('999'),
                }),
            ).toEqual({ kind: rewardsKind, amount: '3000000' });
        },
    );

    it('reads expected rewards from the lifetime figure, never the estimate on the position', () => {
        expect(
            getStakingPositionTotalRewards({
                descriptor: expectedProduct,
                position: positionWithRewards('1000000'),
                lifetimeRewards: settled('2500000000'),
            }),
        ).toEqual({ kind: 'lifetime', amount: '2500000000' });
    });

    it('tells a lifetime figure of zero from one that is unavailable or still loading', () => {
        const position = positionWithRewards('1000000');

        expect(
            getStakingPositionTotalRewards({
                descriptor: expectedProduct,
                position,
                lifetimeRewards: settled('0'),
            }),
        ).toEqual({ kind: 'lifetime', amount: '0' });
        expect(
            getStakingPositionTotalRewards({
                descriptor: expectedProduct,
                position,
                lifetimeRewards: settled(undefined),
            }),
        ).toEqual({ kind: 'unavailable' });
        expect(
            getStakingPositionTotalRewards({
                descriptor: expectedProduct,
                position,
                lifetimeRewards: { amount: undefined, isLoading: true },
            }),
        ).toEqual({ kind: 'loading' });
    });

    it('has no total from a malformed lifetime figure', () => {
        expect(
            getStakingPositionTotalRewards({
                descriptor: expectedProduct,
                position: positionWithRewards('1000000'),
                lifetimeRewards: settled('not a number'),
            }),
        ).toEqual({ kind: 'unavailable' });
    });

    it('leaves the account-wide lifetime figure off a position outside the account totals', () => {
        expect(
            getStakingPositionTotalRewards({
                descriptor: { rewardsKind: 'expected', isCountedInAccountTotals: false },
                position: positionWithRewards('1000000'),
                lifetimeRewards: settled('2500000000'),
            }),
        ).toEqual({ kind: 'unavailable' });
    });
});

describe('isLifetimeStakingRewardsTotal', () => {
    it.each([
        { rewardsKind: 'expected', isCountedInAccountTotals: true, expected: true },
        { rewardsKind: 'expected', isCountedInAccountTotals: false, expected: false },
        { rewardsKind: 'compounded', isCountedInAccountTotals: true, expected: false },
        { rewardsKind: 'claimable', isCountedInAccountTotals: true, expected: false },
    ] as const)(
        'reads the lifetime figure for $rewardsKind rewards, counted: $isCountedInAccountTotals',
        ({ expected, ...descriptor }) => {
            expect(isLifetimeStakingRewardsTotal(descriptor)).toBe(expected);
        },
    );
});
