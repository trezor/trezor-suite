import { isDecimalsValid } from '@suite-common/wallet-utils';
import { BigNumber } from '@trezor/utils';

import { type TradingAmountLimitProps } from '../types';
import { getTradingCryptoLimitAmount } from '../utils/amountLimitUtils';

export type TradingAmountErrorType =
    'min' | 'decimals' | 'minFiat' | 'maxFiat' | 'minCrypto' | 'maxCrypto';

export type TradingAmountErrorKey =
    | 'AMOUNT_IS_TOO_LOW'
    | 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS'
    | 'TR_BUY_VALIDATION_ERROR_MINIMUM_FIAT'
    | 'TR_BUY_VALIDATION_ERROR_MAXIMUM_FIAT'
    | 'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO'
    | 'TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO';

export type TradingAmountError = {
    type: TradingAmountErrorType;
    key: TradingAmountErrorKey;
    values?: Record<string, string | number>;
};

export const isTradingAmountError = (value: unknown): value is TradingAmountError =>
    typeof value === 'object' && value !== null && 'type' in value && 'key' in value;

export const validateTradingAmountIsPositive = (value: string): TradingAmountError | undefined => {
    if (value && Number(value) <= 0) {
        return { type: 'min', key: 'AMOUNT_IS_TOO_LOW' };
    }
};

type TradingAmountDecimalsContext = {
    decimals: number;
};

export const validateTradingAmountDecimals = (
    value: string,
    { decimals }: TradingAmountDecimalsContext,
): TradingAmountError | undefined => {
    if (value && !isDecimalsValid(value, decimals)) {
        return { type: 'decimals', key: 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS', values: { decimals } };
    }
};

type TradingFiatAmountLimitsContext = {
    amountLimits: TradingAmountLimitProps | undefined;
    decimals: number;
    currency: string;
};

export const validateTradingFiatAmountLimits = (
    value: string,
    { amountLimits, decimals, currency }: TradingFiatAmountLimitsContext,
): TradingAmountError | undefined => {
    if (!value || !amountLimits) {
        return undefined;
    }

    const amount = new BigNumber(value);

    if (amountLimits.minFiat && amount.isLessThan(amountLimits.minFiat)) {
        const minimum = new BigNumber(amountLimits.minFiat).toFixed(decimals, BigNumber.ROUND_UP);

        return {
            type: 'minFiat',
            key: 'TR_BUY_VALIDATION_ERROR_MINIMUM_FIAT',
            values: { minimum, currency },
        };
    }

    if (amountLimits.maxFiat && amount.isGreaterThan(amountLimits.maxFiat)) {
        const maximum = new BigNumber(amountLimits.maxFiat).toFixed(decimals, BigNumber.ROUND_DOWN);

        return {
            type: 'maxFiat',
            key: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_FIAT',
            values: { maximum, currency },
        };
    }
};

type TradingCryptoAmountLimitsContext = {
    amountLimits: TradingAmountLimitProps | undefined;
    decimals: number;
};

export const validateTradingCryptoAmountLimits = (
    value: string,
    { amountLimits, decimals }: TradingCryptoAmountLimitsContext,
): TradingAmountError | undefined => {
    if (!value || !amountLimits) {
        return undefined;
    }

    const amount = new BigNumber(value);
    const symbol = amountLimits.currency.toUpperCase();

    if (amountLimits.minCrypto && amount.isLessThan(amountLimits.minCrypto)) {
        const minimum = getTradingCryptoLimitAmount({
            limit: 'min',
            amountLimits,
            isInSats: false,
            cryptoDecimals: decimals,
        });

        return {
            type: 'minCrypto',
            key: 'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO',
            values: { minimum: `${minimum ?? amountLimits.minCrypto} ${symbol}` },
        };
    }

    if (amountLimits.maxCrypto && amount.isGreaterThan(amountLimits.maxCrypto)) {
        const maximum = getTradingCryptoLimitAmount({
            limit: 'max',
            amountLimits,
            isInSats: false,
            cryptoDecimals: decimals,
        });

        return {
            type: 'maxCrypto',
            key: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO',
            values: { maximum: `${maximum ?? amountLimits.maxCrypto} ${symbol}` },
        };
    }
};
