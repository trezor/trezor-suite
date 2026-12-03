import {
    type StakingPositionDetails,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';

import { getStakingPositionDetails } from './getStakingPositionDetails';

const amount = (value: string) => stakingAmountSchema.parse(value);

const tronDetails: StakingPositionDetails = {
    kind: 'tron-staking',
    frozen: { energy: amount('0'), bandwidth: amount('0') },
    delegated: { energy: amount('0'), bandwidth: amount('0') },
    votingPower: amount('5000000'),
    unallocatedVotingPower: amount('2000000'),
    rewardClaimAvailableAt: null,
};

describe('getStakingPositionDetails', () => {
    it('is the details of the position when they are of the kind', () => {
        const position = mockStakingPosition({ details: tronDetails });

        expect(getStakingPositionDetails(position, 'tron-staking')).toBe(tronDetails);
    });

    it('is null for details of another kind', () => {
        const position = mockStakingPosition({ details: tronDetails });

        expect(getStakingPositionDetails(position, 'cardano-delegation')).toBeNull();
    });

    it('is null for a position without details', () => {
        expect(getStakingPositionDetails(mockStakingPosition(), 'tron-staking')).toBeNull();
    });

    it('is null without a position', () => {
        expect(getStakingPositionDetails(null, 'tron-staking')).toBeNull();
    });
});
