import { stakingAmountSchema } from '@suite-common/earn-staking-common';
import { mockComposedStakingStep, mockStakingPlan } from '@suite-common/earn-staking-common/mocks';

import { getStakingReviewAmount } from './getStakingReviewAmount';

const amount = (value: string) => stakingAmountSchema.parse(value);

describe('getStakingReviewAmount', () => {
    it('is the amount the user asked to stake, without the rent the transaction adds', () => {
        const plan = mockStakingPlan({ operation: 'stake', amount: amount('1000000000') });
        const composedStep = mockComposedStakingStep({
            outputs: [{ address: 'stake-account', amount: amount('1002282880') }],
        });

        expect(getStakingReviewAmount({ plan, composedStep })).toBe('1000000000');
    });

    it('is the amount the user asked to unstake', () => {
        const plan = mockStakingPlan({ operation: 'unstake', amount: amount('500000000') });

        expect(getStakingReviewAmount({ plan, composedStep: mockComposedStakingStep() })).toBe(
            '500000000',
        );
    });

    it('is what the composed transaction pays out for a claim', () => {
        const plan = mockStakingPlan({ operation: 'withdraw', amount: amount('1500000000') });
        const composedStep = mockComposedStakingStep({
            outputs: [
                { address: 'account', amount: amount('1502282880') },
                { address: 'account', amount: amount('700000000') },
            ],
        });

        expect(getStakingReviewAmount({ plan, composedStep })).toBe('2202282880');
    });
});
