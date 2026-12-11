import { typedObjectTransformValues } from '@trezor/utils';

import { type StakingAmount, stakingAmountSchema } from '../src';

const DEFAULT_VOTES_IN_SUN = { TLuganodes: '3000000', TP2P: '2000000' };

export const mockStakingVoteAllocation = (
    votesInSun: Record<string, string> = DEFAULT_VOTES_IN_SUN,
): Record<string, StakingAmount> =>
    typedObjectTransformValues(votesInSun, votes => stakingAmountSchema.parse(votes));
