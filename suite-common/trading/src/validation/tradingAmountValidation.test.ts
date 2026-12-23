import { type TradingAmountLimitProps } from '../types';
import {
    type TradingAmountError,
    getTradingAmountErrorLimit,
    isTradingAmountError,
    isTradingAmountErrorBlockingQuotes,
    validateTradingAmountDecimals,
    validateTradingAmountIsInteger,
    validateTradingAmountIsPositive,
    validateTradingCryptoAmountLimits,
    validateTradingFiatAmountLimits,
} from './tradingAmountValidation';

const amountLimits: TradingAmountLimitProps = {
    currency: 'btc',
    minFiat: '20.005',
    maxFiat: '5000.999',
    minCrypto: '0.0002',
    maxCrypto: '0.5',
};

describe('validateTradingAmountIsPositive', () => {
    it('skips an empty amount', () => {
        expect(validateTradingAmountIsPositive('')).toBeUndefined();
    });

    it('accepts a positive amount', () => {
        expect(validateTradingAmountIsPositive('0.1')).toBeUndefined();
    });

    it.each(['0', '0.00', '-1'])('rejects %s', value => {
        expect(validateTradingAmountIsPositive(value)).toEqual({ type: 'notPositive' });
    });
});

describe('validateTradingAmountIsInteger', () => {
    it('skips an empty amount', () => {
        expect(validateTradingAmountIsInteger('')).toBeUndefined();
    });

    it('accepts a whole number', () => {
        expect(validateTradingAmountIsInteger('150000')).toBeUndefined();
    });

    it('rejects a fraction', () => {
        expect(validateTradingAmountIsInteger('150000.5')).toEqual({ type: 'integer' });
    });
});

describe('validateTradingAmountDecimals', () => {
    it('skips an empty amount', () => {
        expect(validateTradingAmountDecimals('', { decimals: 2 })).toBeUndefined();
    });

    it('accepts an amount within the allowed decimals', () => {
        expect(validateTradingAmountDecimals('10.25', { decimals: 2 })).toBeUndefined();
    });

    it('rejects an amount with too many decimals', () => {
        expect(validateTradingAmountDecimals('10.255', { decimals: 2 })).toEqual({
            type: 'decimals',
            decimals: 2,
        });
    });
});

describe('validateTradingFiatAmountLimits', () => {
    const context = { amountLimits };

    it('skips an empty amount', () => {
        expect(validateTradingFiatAmountLimits('', context)).toBeUndefined();
    });

    it('skips when the limits are not known yet', () => {
        expect(validateTradingFiatAmountLimits('1', { amountLimits: undefined })).toBeUndefined();
    });

    it.each(['20.01', '100', '5000.99'])('accepts %s inside the limits', value => {
        expect(validateTradingFiatAmountLimits(value, context)).toBeUndefined();
    });

    it('rounds the minimum up to the fiat decimals', () => {
        expect(validateTradingFiatAmountLimits('20', context)).toEqual({
            type: 'minFiat',
            amount: '20.01',
        });
    });

    it('rounds the maximum down to the fiat decimals', () => {
        expect(validateTradingFiatAmountLimits('5001', context)).toEqual({
            type: 'maxFiat',
            amount: '5000.99',
        });
    });
});

describe('validateTradingCryptoAmountLimits', () => {
    const context = { amountLimits, decimals: 8 };

    it('skips an empty amount', () => {
        expect(validateTradingCryptoAmountLimits('', context)).toBeUndefined();
    });

    it('skips when the limits are not known yet', () => {
        expect(
            validateTradingCryptoAmountLimits('1', { ...context, amountLimits: undefined }),
        ).toBeUndefined();
    });

    it.each(['0.0002', '0.1', '0.5'])('accepts %s inside the limits', value => {
        expect(validateTradingCryptoAmountLimits(value, context)).toBeUndefined();
    });

    it('reports the minimum', () => {
        expect(validateTradingCryptoAmountLimits('0.0001', context)).toEqual({
            type: 'minCrypto',
            amount: '0.0002',
        });
    });

    it('reports the maximum', () => {
        expect(validateTradingCryptoAmountLimits('0.6', context)).toEqual({
            type: 'maxCrypto',
            amount: '0.5',
        });
    });
});

describe('getTradingAmountErrorLimit', () => {
    it.each([
        { type: 'minFiat', limit: 'min', amountType: 'fiat' },
        { type: 'maxFiat', limit: 'max', amountType: 'fiat' },
        { type: 'minCrypto', limit: 'min', amountType: 'crypto' },
        { type: 'maxCrypto', limit: 'max', amountType: 'crypto' },
    ] as const)('reads the $limit $amountType limit', ({ type, limit, amountType }) => {
        expect(getTradingAmountErrorLimit({ type, amount: '10' })).toEqual({
            limit,
            amountType,
            amount: '10',
        });
    });

    it('returns no limit for an error that is not a limit', () => {
        expect(getTradingAmountErrorLimit({ type: 'decimals', decimals: 2 })).toBeUndefined();
    });
});

describe('isTradingAmountErrorBlockingQuotes', () => {
    it.each<{ reason: string; error: TradingAmountError | undefined; isBlocking: boolean }>([
        { reason: 'no error', error: undefined, isBlocking: false },
        { reason: 'a limit error', error: { type: 'minFiat', amount: '20' }, isBlocking: false },
        { reason: 'a decimals error', error: { type: 'decimals', decimals: 2 }, isBlocking: true },
        { reason: 'an integer error', error: { type: 'integer' }, isBlocking: true },
    ])('is $isBlocking for $reason', ({ error, isBlocking }) => {
        expect(isTradingAmountErrorBlockingQuotes(error)).toBe(isBlocking);
    });
});

describe('isTradingAmountError', () => {
    it('accepts a trading amount error', () => {
        const error: TradingAmountError = { type: 'notPositive' };

        expect(isTradingAmountError(error)).toBe(true);
    });

    it.each([undefined, null, 'notPositive', {}])('rejects %p', value => {
        expect(isTradingAmountError(value)).toBe(false);
    });
});
