import { earnStakingQueryKeys } from '@suite-common/earn-staking-api';

import { queryKeys } from './index';

describe('queryKeys', () => {
    it('exposes each feature registry under its scope', () => {
        expect(queryKeys.earnStaking).toEqual(earnStakingQueryKeys);
    });
});
