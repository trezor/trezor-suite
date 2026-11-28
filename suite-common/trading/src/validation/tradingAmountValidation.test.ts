import { type TradingAmountLimitProps } from '../types';
import {
    type TradingAmountError,
    isTradingAmountError,
    validateTradingAmountDecimals,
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
        expect(validateTradingAmountIsPositive(value)).toEqual({
            type: 'min',
            key: 'AMOUNT_IS_TOO_LOW',
        });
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
            key: 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS',
            values: { decimals: 2 },
        });
    });
});

describe('validateTradingFiatAmountLimits', () => {
    const context = { amountLimits, decimals: 2, currency: 'EUR' };

    it('skips an empty amount', () => {
        expect(validateTradingFiatAmountLimits('', context)).toBeUndefined();
    });

    it('skips when the limits are not known yet', () => {
        expect(
            validateTradingFiatAmountLimits('1', { ...context, amountLimits: undefined }),
        ).toBeUndefined();
    });

    it.each(['20.005', '100', '5000.999'])('accepts %s inside the limits', value => {
        expect(validateTradingFiatAmountLimits(value, context)).toBeUndefined();
    });

    it('rounds the minimum up to the currency decimals', () => {
        expect(validateTradingFiatAmountLimits('20', context)).toEqual({
            type: 'minFiat',
            key: 'TR_BUY_VALIDATION_ERROR_MINIMUM_FIAT',
            values: { minimum: '20.01', currency: 'EUR' },
        });
    });

    it('rounds the maximum down to the currency decimals', () => {
        expect(validateTradingFiatAmountLimits('5001', context)).toEqual({
            type: 'maxFiat',
            key: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_FIAT',
            values: { maximum: '5000.99', currency: 'EUR' },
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

    it('reports the minimum with the asset symbol', () => {
        expect(validateTradingCryptoAmountLimits('0.0001', context)).toEqual({
            type: 'minCrypto',
            key: 'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO',
            values: { minimum: '0.0002 BTC' },
        });
    });

    it('reports the maximum with the asset symbol', () => {
        expect(validateTradingCryptoAmountLimits('0.6', context)).toEqual({
            type: 'maxCrypto',
            key: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO',
            values: { maximum: '0.5 BTC' },
        });
    });
});

describe('isTradingAmountError', () => {
    it('accepts a trading amount error', () => {
        const error: TradingAmountError = { type: 'min', key: 'AMOUNT_IS_TOO_LOW' };

        expect(isTradingAmountError(error)).toBe(true);
    });

    it.each([undefined, null, 'AMOUNT_IS_TOO_LOW', { type: 'min' }])('rejects %p', value => {
        expect(isTradingAmountError(value)).toBe(false);
    });
});
