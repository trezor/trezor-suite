import { type Account } from '@suite-common/wallet-types';
import {
    getAmountValidationResult,
    getNetworkReserve,
    isAmountWithinNetworkReserve,
    isDecimalsValid,
    isInteger,
} from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber, hasProp } from '@trezor/utils';

import { type TradingAmountLimitProps, type TradingAmountType } from '../types';
import {
    type TradingAmountLimitType,
    getTradingCryptoLimitAmount,
    getTradingFiatLimitAmount,
} from '../utils/amountLimitUtils';

type TradingAmountLimitErrorType = 'minFiat' | 'maxFiat' | 'minCrypto' | 'maxCrypto';

export type TradingAmountError =
    | { type: 'notPositive' }
    | { type: 'integer' }
    | { type: 'decimals'; decimals: number }
    | { type: TradingAmountLimitErrorType; amount: string }
    | { type: 'notEnoughBalance' }
    | { type: 'accountReserve'; reserve: string; networkSymbol: NetworkSymbol }
    | { type: 'networkReserve' }
    | { type: 'compose'; key: string; values?: Record<string, string> };

export type TradingAmountErrorLimit = {
    limit: TradingAmountLimitType;
    amountType: TradingAmountType;
    amount: string;
};

const TRADING_AMOUNT_LIMIT_ERRORS: Record<
    TradingAmountLimitErrorType,
    Pick<TradingAmountErrorLimit, 'limit' | 'amountType'>
> = {
    minFiat: { limit: 'min', amountType: 'fiat' },
    maxFiat: { limit: 'max', amountType: 'fiat' },
    minCrypto: { limit: 'min', amountType: 'crypto' },
    maxCrypto: { limit: 'max', amountType: 'crypto' },
};

export const isTradingAmountError = (value: unknown): value is TradingAmountError =>
    hasProp(value, 'type');

export const getTradingAmountErrorLimit = (
    error: TradingAmountError,
): TradingAmountErrorLimit | undefined =>
    'amount' in error
        ? { ...TRADING_AMOUNT_LIMIT_ERRORS[error.type], amount: error.amount }
        : undefined;

export const isTradingAmountErrorBlockingQuotes = (error: TradingAmountError | undefined) =>
    !!error && !getTradingAmountErrorLimit(error);

export const validateTradingAmountIsPositive = (value: string): TradingAmountError | undefined => {
    if (value && Number(value) <= 0) {
        return { type: 'notPositive' };
    }
};

export const validateTradingAmountIsInteger = (value: string): TradingAmountError | undefined => {
    if (value && !isInteger(value)) {
        return { type: 'integer' };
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
        return { type: 'decimals', decimals };
    }
};

type TradingFiatAmountLimitsContext = {
    amountLimits: TradingAmountLimitProps | undefined;
};

export const validateTradingFiatAmountLimits = (
    value: string,
    { amountLimits }: TradingFiatAmountLimitsContext,
): TradingAmountError | undefined => {
    if (!value || !amountLimits) {
        return undefined;
    }

    const amount = new BigNumber(value);
    const minimum = getTradingFiatLimitAmount({ limit: 'min', amountLimits });
    const maximum = getTradingFiatLimitAmount({ limit: 'max', amountLimits });

    if (minimum && amount.isLessThan(minimum)) {
        return { type: 'minFiat', amount: minimum };
    }

    if (maximum && amount.isGreaterThan(maximum)) {
        return { type: 'maxFiat', amount: maximum };
    }
};

type TradingCryptoAmountLimitsContext = {
    amountLimits: TradingAmountLimitProps | undefined;
    decimals: number;
};

export const validateTradingCryptoAmountLimits = (
    amountInUnits: string,
    { amountLimits, decimals }: TradingCryptoAmountLimitsContext,
): TradingAmountError | undefined => {
    if (!amountInUnits || !amountLimits) {
        return undefined;
    }

    const amount = new BigNumber(amountInUnits);
    const limitParams = { amountLimits, cryptoDecimals: decimals };
    const minimum = getTradingCryptoLimitAmount({ limit: 'min', ...limitParams });
    const maximum = getTradingCryptoLimitAmount({ limit: 'max', ...limitParams });

    if (minimum && amount.isLessThan(minimum)) {
        return { type: 'minCrypto', amount: minimum };
    }

    if (maximum && amount.isGreaterThan(maximum)) {
        return { type: 'maxCrypto', amount: maximum };
    }
};

type ValidateTradingAmountBalanceParams = {
    account: Account | undefined;
    contractAddress: string | undefined;
    isAmountInSats: boolean;
};

export const validateTradingAmountBalance = (
    value: string,
    { account, contractAddress, isAmountInSats }: ValidateTradingAmountBalanceParams,
): TradingAmountError | undefined => {
    if (!value || !account) {
        return undefined;
    }

    const result = getAmountValidationResult({
        amount: value,
        account,
        contractAddress,
        areSatsUsed: isAmountInSats,
    });

    switch (result.type) {
        case 'ok':
            return undefined;
        case 'not_enough':
            return { type: 'notEnoughBalance' };
        case 'reserve':
            return {
                type: 'accountReserve',
                reserve: result.reserve,
                networkSymbol: account.symbol,
            };
        default:
            return exhaustive(result);
    }
};

type ValidateTradingAmountNetworkReserveParams = {
    account: Account | undefined;
    contractAddress: string | undefined;
    isNetworkReserveEnabled: boolean;
    fee?: string;
};

// TODO(native-sync): replace the network-reserve test in suite-native-app/module-trading/src/utils/general/validationSchemes.ts
export const validateTradingAmountNetworkReserve = (
    amountInUnits: string,
    {
        account,
        contractAddress,
        isNetworkReserveEnabled,
        fee,
    }: ValidateTradingAmountNetworkReserveParams,
): TradingAmountError | undefined => {
    if (!account) {
        return undefined;
    }

    const reserve = getNetworkReserve({
        symbol: account.symbol,
        contractAddress,
        isEnabled: isNetworkReserveEnabled,
    });

    if (
        !isAmountWithinNetworkReserve({
            reserve,
            balance: account.formattedBalance,
            fee,
            amount: amountInUnits,
        })
    ) {
        return { type: 'networkReserve' };
    }
};
