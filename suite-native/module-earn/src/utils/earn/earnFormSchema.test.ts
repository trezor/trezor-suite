import { asNetworkSymbol } from '@trezor/network-module-types';

import { type EarnFormContext, earnFormValidationSchema } from './earnFormSchema';

const translate = ((id: string) => id) as EarnFormContext['translate'];

// An account of 3 ETH with a product that stakes from 0.1 ETH and keeps 0.01 ETH back.
const context: EarnFormContext = {
    symbol: asNetworkSymbol('eth'),
    availableBalance: '3',
    minAmount: '0.1',
    maxAmount: '2.99',
    maxStakeAmount: '1000',
    decimals: 18,
    translate,
};

const validate = (amount: string, overrides: Partial<EarnFormContext> = {}) =>
    earnFormValidationSchema
        .validate({ amount }, { context: { ...context, ...overrides } })
        .then(() => null)
        .catch((error: { message: string }) => error.message);

describe('earnFormValidationSchema', () => {
    it.each(['0.1', '1', '2.99'])('takes %s, within the bounds of the product', async amount => {
        expect(await validate(amount)).toBeNull();
    });

    it('refuses an amount below the least the product stakes', async () => {
        expect(await validate('0.05')).toBe('earn.stakingFormScreen.validation.amountBelowMinimum');
    });

    it('says that the reserve for later fees is what holds an amount within the balance back', async () => {
        expect(await validate('2.995')).toBe('earn.stakingFormScreen.validation.feeBufferReserve');
    });

    it('refuses an amount above the balance', async () => {
        expect(await validate('3.5')).toBe('earn.stakingFormScreen.validation.insufficientBalance');
    });

    it('refuses an amount above the most the product stakes at all', async () => {
        expect(await validate('1001', { availableBalance: '2000', maxAmount: '1000' })).toBe(
            'earn.earnAmountValidation.amountExceedsMax',
        );
    });

    it('refuses zero and an amount finer than the network counts', async () => {
        expect(await validate('0', { minAmount: undefined })).toBe(
            'earn.earnAmountValidation.amountIsZero',
        );
        expect(await validate('1.0000000000000000001')).toBe(
            'earn.earnAmountValidation.tooManyDecimals',
        );
    });

    it('holds an amount against the balance alone until the product gave its bounds', async () => {
        const withoutBounds = {
            minAmount: undefined,
            maxAmount: undefined,
            maxStakeAmount: undefined,
        };

        expect(await validate('0.05', withoutBounds)).toBeNull();
        expect(await validate('3.5', withoutBounds)).toBe(
            'earn.stakingFormScreen.validation.insufficientBalance',
        );
    });
});
