import { type TranslationFunction, isTranslationKey } from '@suite/intl';
import { type TradingAmountError } from '@suite-common/trading';
import { getDisplaySymbol } from '@suite-common/wallet-config';
import { exhaustive } from '@trezor/type-utils';

export type AmountErrorMessageDeps = {
    translationString: TranslationFunction;
    formatFiatAmount: (amount: string) => string;
    formatCryptoAmount: (amount: string) => string;
};

const getComposeErrorKey = (key: string) =>
    key === 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT'
        ? 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE'
        : key;

export const getAmountErrorMessage = (
    error: TradingAmountError,
    { translationString, formatFiatAmount, formatCryptoAmount }: AmountErrorMessageDeps,
): string | undefined => {
    switch (error.type) {
        case 'notPositive':
            return translationString('AMOUNT_IS_TOO_LOW');
        case 'integer':
            return translationString('AMOUNT_IS_NOT_INTEGER');
        case 'decimals':
            return translationString('AMOUNT_IS_NOT_IN_RANGE_DECIMALS', {
                decimals: error.decimals,
            });
        case 'minFiat':
            return translationString('TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO', {
                minimum: formatFiatAmount(error.amount),
            });
        case 'maxFiat':
            return translationString('TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO', {
                maximum: formatFiatAmount(error.amount),
            });
        case 'minCrypto':
            return translationString('TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO', {
                minimum: formatCryptoAmount(error.amount),
            });
        case 'maxCrypto':
            return translationString('TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO', {
                maximum: formatCryptoAmount(error.amount),
            });
        case 'notEnoughBalance':
            return translationString('AMOUNT_IS_NOT_ENOUGH');
        case 'accountReserve':
            return translationString('AMOUNT_IS_MORE_THAN_RESERVE', {
                reserve: error.reserve,
                displaySymbol: getDisplaySymbol(error.networkSymbol),
            });
        case 'networkReserve':
            return translationString('AMOUNT_EXCEEDS_NETWORK_RESERVE');
        case 'compose': {
            const key = getComposeErrorKey(error.key);

            return isTranslationKey(key) ? translationString(key, error.values) : undefined;
        }
        default:
            return exhaustive(error);
    }
};
