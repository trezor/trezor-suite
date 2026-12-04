import { stakingProviderIdSchema } from '@suite-common/earn-staking-common';
import { EarnProvider } from '@suite-common/suite-types/src/staking';

import { getStakingEarnProvider } from './getStakingEarnProvider';

describe('getStakingEarnProvider', () => {
    it('names Everstake for the stake modal', () => {
        expect(getStakingEarnProvider(stakingProviderIdSchema.parse('everstake'))).toBe(
            EarnProvider.Everstake,
        );
    });

    it.each(['fivebinaries', 'external', 'curated'])(
        'names no provider the stake modal does not know, as %s',
        providerId => {
            expect(getStakingEarnProvider(stakingProviderIdSchema.parse(providerId))).toBeNull();
        },
    );
});
