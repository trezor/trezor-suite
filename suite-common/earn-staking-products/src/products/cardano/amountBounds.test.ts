import { StakingAmount } from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';

import { getCardanoAmountBounds } from './amountBounds';

const ADA = '000000';

const position = mockStakingPosition({
    balances: {
        staked: StakingAmount.orThrow(`1000${ADA}`),
        pending: StakingAmount.orThrow('0'),
        unstaking: StakingAmount.orThrow('0'),
        withdrawable: StakingAmount.orThrow('0'),
        rewards: StakingAmount.orThrow('5250000'),
    },
    operations: ['unstake', 'claim', 'vote'],
});

describe('getCardanoAmountBounds', () => {
    it('unstakes exactly the staked balance', () => {
        expect(getCardanoAmountBounds({ position, operation: 'unstake' })).toEqual({
            min: `1000${ADA}`,
            max: `1000${ADA}`,
        });
    });

    it('claims exactly the reward balance', () => {
        expect(getCardanoAmountBounds({ position, operation: 'claim' })).toEqual({
            min: '5250000',
            max: '5250000',
        });
    });

    it('takes no amount for a vote', () => {
        expect(getCardanoAmountBounds({ position, operation: 'vote' })).toEqual({
            min: '0',
            max: '0',
        });
    });

    it.each(['unstake', 'claim', 'vote'] as const)(
        'has no valid amount to %s without a position',
        operation => {
            expect(getCardanoAmountBounds({ position: null, operation })).toEqual({
                min: '1',
                max: '0',
            });
        },
    );

    it.each(['unstake', 'claim', 'vote'] as const)(
        'has no valid amount to %s while the position does not offer it',
        operation => {
            expect(
                getCardanoAmountBounds({
                    position: { ...position, operations: [] },
                    operation,
                }),
            ).toEqual({ min: '1', max: '0' });
        },
    );
});
