import { BigNumber } from '@trezor/utils';

import { fromBaseCurrencyToCryptoUnit, sumFiatValues, toFiatCurrency } from './fiatConverterUtils';

const rate = 3007.1079886708517;
const rateString = '3007.1079886708517';

describe('fiatConverter utils: toFiatCurrency', () => {
    it('to existing fiat currency', () => {
        expect(toFiatCurrency({ amount: '1', rate })?.toFixed(2)).toBe('3007.11');
        expect(toFiatCurrency({ amount: '0', rate })?.toFixed(2)).toBe('0.00');
        expect(toFiatCurrency({ amount: '1.00000000000', rate })?.toFixed(2)).toBe('3007.11');
    });

    it('non-numeric amount to fiat currency', () => {
        expect(toFiatCurrency({ amount: '12133.3131.3141.4', rate })).toBe(null);
    });

    it('to existing fiat missing network rates', () => {
        expect(toFiatCurrency({ amount: '1', rate: undefined })).toBe(null);
    });
});

describe('fiatConverter utils: fromFiatCurrency', () => {
    it('from existing fiat currency', () => {
        expect(fromBaseCurrencyToCryptoUnit({ fiatAmount: rateString, rate })?.toFixed(2)).toBe(
            '1.00',
        );
        expect(fromBaseCurrencyToCryptoUnit({ fiatAmount: '0', rate })?.toFixed(2)).toBe('0.00');
        expect(fromBaseCurrencyToCryptoUnit({ fiatAmount: rateString, rate })?.toFixed(2)).toBe(
            '1.00',
        );
    });

    it('non-numeric amount to fiat currency', () => {
        expect(fromBaseCurrencyToCryptoUnit({ fiatAmount: '12133.3131.3141.4', rate })).toBe(null);
    });

    it('different decimals', () => {
        expect(fromBaseCurrencyToCryptoUnit({ fiatAmount: rateString, rate })?.toFixed(2)).toBe(
            '1.00',
        );
        expect(fromBaseCurrencyToCryptoUnit({ fiatAmount: '0', rate })?.toFixed(2)).toBe('0.00');
        expect(fromBaseCurrencyToCryptoUnit({ fiatAmount: rateString, rate })?.toFixed(2)).toBe(
            '1.00',
        );
    });

    it('from fiat currency with comma decimal separator', () => {
        expect(
            fromBaseCurrencyToCryptoUnit({ fiatAmount: '3007,1079886708517', rate })?.toFixed(2),
        ).toBe('1.00');
    });

    it('missing fiat rates', () => {
        expect(fromBaseCurrencyToCryptoUnit({ fiatAmount: '1', rate: undefined })).toBe(null);
    });
});

describe('sumFiatValues', () => {
    it.each([
        { description: 'no values', values: [], expected: null },
        { description: 'only unknown values', values: [null, null], expected: null },
        {
            description: 'known values',
            values: [new BigNumber(1), new BigNumber(2)],
            expected: '3',
        },
        {
            description: 'known and unknown values',
            values: [new BigNumber(1), null, new BigNumber(2)],
            expected: '3',
        },
    ])('sums $description', ({ values, expected }) => {
        expect(sumFiatValues(values)?.toFixed() ?? null).toBe(expected);
    });
});
