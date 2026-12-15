import {
    type BuyFormSelectorState,
    type TradingAmountErrorType,
    type TradingAmountLimitType,
    getTradingCryptoLimitAmount,
    getTradingFiatLimitAmount,
    selectBuyFormAmountError,
    selectBuyFormValidationContext,
} from '@suite-common/trading';

export type BuyFormAmountLimit = {
    limit: TradingAmountLimitType;
    amountType: 'fiat' | 'crypto';
    amount: string;
};

const AMOUNT_LIMIT_ERRORS: Partial<
    Record<TradingAmountErrorType, Pick<BuyFormAmountLimit, 'limit' | 'amountType'>>
> = {
    minFiat: { limit: 'min', amountType: 'fiat' },
    maxFiat: { limit: 'max', amountType: 'fiat' },
    minCrypto: { limit: 'min', amountType: 'crypto' },
    maxCrypto: { limit: 'max', amountType: 'crypto' },
};

export const selectBuyFormAmountLimit = (
    state: BuyFormSelectorState,
): BuyFormAmountLimit | undefined => {
    const error = selectBuyFormAmountError(state);
    const limitError = error && AMOUNT_LIMIT_ERRORS[error.type];
    const { amountLimits, cryptoDecimals, isAmountInSats } = selectBuyFormValidationContext(state);

    if (!limitError || !amountLimits) {
        return undefined;
    }

    const { limit, amountType } = limitError;
    const amount =
        amountType === 'fiat'
            ? getTradingFiatLimitAmount({ limit, amountLimits })
            : getTradingCryptoLimitAmount({
                  limit,
                  amountLimits,
                  isInSats: isAmountInSats,
                  cryptoDecimals,
              });

    return amount === undefined ? undefined : { limit, amountType, amount };
};

export const selectBuyFormCanFillAmountLimit = (state: BuyFormSelectorState) =>
    !!selectBuyFormAmountLimit(state);
