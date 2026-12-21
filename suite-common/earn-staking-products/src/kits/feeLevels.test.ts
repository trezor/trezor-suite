import { stakingAmountSchema, stakingErrorFeeLevelSchema } from '@suite-common/earn-staking-common';

import { getInsufficientBalanceFeeLevel } from './feeLevels';

describe('getInsufficientBalanceFeeLevel', () => {
    it('names the symbol in the message, with the fee the level would cost when it was priced', () => {
        const priced = getInsufficientBalanceFeeLevel({
            networkDisplaySymbol: 'ETH',
            fee: stakingAmountSchema.parse('10400000000000000'),
        });

        expect(priced).toEqual({
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
            errorMessage: {
                id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                values: { networkDisplaySymbol: 'ETH' },
            },
            fee: '10400000000000000',
        });
        expect(getInsufficientBalanceFeeLevel({ networkDisplaySymbol: 'SOL' })).not.toHaveProperty(
            'fee',
        );
        expect(stakingErrorFeeLevelSchema.safeParse(priced).success).toBe(true);
    });
});
