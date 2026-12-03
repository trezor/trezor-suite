import { type StakingPosition, stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';

import { getStakingPositionTotalRewards } from './getStakingPositionTotalRewards';

const amount = (value: string) => stakingAmountSchema.parse(value);

const positionWithRewards = (rewards: string): StakingPosition =>
    mockStakingPosition({
        balances: { ...mockStakingPosition().balances, rewards: amount(rewards) },
    });

describe('getStakingPositionTotalRewards', () => {
    it.each(['compounded', 'claimable'] as const)(
        'reads %s rewards from the position, whatever the lifetime figure',
        rewardsKind => {
            expect(
                getStakingPositionTotalRewards({
                    descriptor: { rewardsKind, isCountedInAccountTotals: true },
                    position: positionWithRewards('3000000'),
                    lifetimeRewards: '999',
                }),
            ).toBe('3000000');
        },
    );

    it('reads expected rewards from the lifetime figure, never the estimate on the position', () => {
        expect(
            getStakingPositionTotalRewards({
                descriptor: { rewardsKind: 'expected', isCountedInAccountTotals: true },
                position: positionWithRewards('1000000'),
                lifetimeRewards: '2500000000',
            }),
        ).toBe('2500000000');
    });

    it('has no total for expected rewards without a lifetime figure', () => {
        expect(
            getStakingPositionTotalRewards({
                descriptor: { rewardsKind: 'expected', isCountedInAccountTotals: true },
                position: positionWithRewards('1000000'),
                lifetimeRewards: undefined,
            }),
        ).toBeNull();
    });

    it('leaves the account-wide lifetime figure off a position outside the account totals', () => {
        expect(
            getStakingPositionTotalRewards({
                descriptor: { rewardsKind: 'expected', isCountedInAccountTotals: false },
                position: positionWithRewards('1000000'),
                lifetimeRewards: '2500000000',
            }),
        ).toBeNull();
    });

    it('has no total for a malformed lifetime figure', () => {
        expect(
            getStakingPositionTotalRewards({
                descriptor: { rewardsKind: 'expected', isCountedInAccountTotals: true },
                position: positionWithRewards('1000000'),
                lifetimeRewards: '2.5',
            }),
        ).toBeNull();
    });
});
