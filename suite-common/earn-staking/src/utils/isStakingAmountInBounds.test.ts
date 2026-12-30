import { stakingAmountSchema } from '@suite-common/earn-staking-common';

import { isStakingAmountInBounds } from './isStakingAmountInBounds';

describe('isStakingAmountInBounds', () => {
    const bounds = { min: stakingAmountSchema.parse('10'), max: stakingAmountSchema.parse('100') };

    it.each(['10', '55', '100'])('takes %s, within the bounds or on them', amount => {
        expect(isStakingAmountInBounds(stakingAmountSchema.parse(amount), bounds)).toBe(true);
    });

    it.each(['9', '101'])('refuses %s, outside the bounds', amount => {
        expect(isStakingAmountInBounds(stakingAmountSchema.parse(amount), bounds)).toBe(false);
    });

    it('refuses a missing amount, and any amount while the product gives no bounds', () => {
        expect(isStakingAmountInBounds(null, bounds)).toBe(false);
        expect(isStakingAmountInBounds(stakingAmountSchema.parse('55'), null)).toBe(false);
    });
});
