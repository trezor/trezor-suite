import { type TranslationFunction } from '@suite/intl';
import { type TradingAmountError } from '@suite-common/trading';

export type AmountErrorMessageDeps = {
    translationString: TranslationFunction;
    formatFiatAmount: (amount: string) => string;
    formatCryptoAmount: (amount: string) => string;
};

export const getAmountErrorMessage = (
    error: TradingAmountError,
    { translationString, formatFiatAmount, formatCryptoAmount }: AmountErrorMessageDeps,
): string => {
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
    }
};
