import { asAmountSubunit, isDecimalsValid, subunitsToUnits } from '@suite-common/wallet-utils';
import { BigNumber, localizeNumber } from '@trezor/utils';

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

export type TradingAmountErrorLimit = {
    placeholder: 'minimum' | 'maximum';
    amount: string;
    unitLabel: string;
};

export type TradingAmountError = {
    type: TradingAmountErrorType;
    key: TradingAmountErrorKey;
    values?: Record<string, string | number>;
    limit?: TradingAmountErrorLimit;
};

export const getTradingAmountErrorValues = (
    { values, limit }: TradingAmountError,
    locale: string,
): TradingAmountError['values'] =>
    limit
        ? { [limit.placeholder]: `${localizeNumber(limit.amount, locale)} ${limit.unitLabel}` }
        : values;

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

const SATS_LABEL = 'sat';

type TradingCryptoAmountLimitsContext = {
    amountLimits: TradingAmountLimitProps | undefined;
    decimals: number;
    isInSats: boolean;
};

export const validateTradingCryptoAmountLimits = (
    value: string,
    { amountLimits, decimals, isInSats }: TradingCryptoAmountLimitsContext,
): TradingAmountError | undefined => {
    if (!value || !amountLimits) {
        return undefined;
    }

    const typedAmount = new BigNumber(value);
    const amount = isInSats
        ? subunitsToUnits({ value: asAmountSubunit(typedAmount), decimals })
        : typedAmount;
    const unitLabel = isInSats ? SATS_LABEL : amountLimits.currency.toUpperCase();

    if (amountLimits.minCrypto && amount.isLessThan(amountLimits.minCrypto)) {
        const limitAmount =
            getTradingCryptoLimitAmount({
                limit: 'min',
                amountLimits,
                isInSats,
                cryptoDecimals: decimals,
            }) ?? amountLimits.minCrypto;

        return {
            type: 'minCrypto',
            key: 'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO',
            values: { minimum: `${limitAmount} ${unitLabel}` },
            limit: { placeholder: 'minimum', amount: limitAmount, unitLabel },
        };
    }

    if (amountLimits.maxCrypto && amount.isGreaterThan(amountLimits.maxCrypto)) {
        const limitAmount =
            getTradingCryptoLimitAmount({
                limit: 'max',
                amountLimits,
                isInSats,
                cryptoDecimals: decimals,
            }) ?? amountLimits.maxCrypto;

        return {
            type: 'maxCrypto',
            key: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO',
            values: { maximum: `${limitAmount} ${unitLabel}` },
            limit: { placeholder: 'maximum', amount: limitAmount, unitLabel },
        };
    }
};
