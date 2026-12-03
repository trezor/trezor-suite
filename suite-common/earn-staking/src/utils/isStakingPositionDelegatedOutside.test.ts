import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';

import { isStakingPositionDelegatedOutside } from './isStakingPositionDelegatedOutside';

const delegatedPosition = mockStakingPosition();
const undelegatedPosition = mockStakingPosition({ targets: [] });

describe('isStakingPositionDelegatedOutside', () => {
    it('is true for a delegated position of a product that takes no new stake', () => {
        expect(
            isStakingPositionDelegatedOutside({
                position: delegatedPosition,
                descriptor: { operations: ['unstake', 'claim', 'vote'] },
            }),
        ).toBe(true);
    });

    it('is false for a delegated position of a product that takes new stake', () => {
        expect(
            isStakingPositionDelegatedOutside({
                position: delegatedPosition,
                descriptor: { operations: ['stake', 'unstake'] },
            }),
        ).toBe(false);
    });

    it('is false for a position delegated nowhere, such as a stake key without a pool', () => {
        expect(
            isStakingPositionDelegatedOutside({
                position: undelegatedPosition,
                descriptor: { operations: ['unstake', 'claim', 'vote'] },
            }),
        ).toBe(false);
    });
});
