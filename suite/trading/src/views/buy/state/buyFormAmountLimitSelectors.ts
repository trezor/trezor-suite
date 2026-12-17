import {
    type BuyFormSelectorState,
    type TradingAmountErrorLimit,
    getTradingAmountErrorLimit,
    selectBuyFormAmountError,
    selectBuyFormValidationContext,
    unitsToCryptoInput,
} from '@suite-common/trading';

export const selectBuyFormAmountLimit = (
    state: BuyFormSelectorState,
): TradingAmountErrorLimit | undefined => {
    const error = selectBuyFormAmountError(state);
    const amountLimit = error && getTradingAmountErrorLimit(error);

    if (amountLimit?.amountType !== 'crypto') {
        return amountLimit;
    }

    const { cryptoDecimals, isAmountInSats } = selectBuyFormValidationContext(state);

    return {
        ...amountLimit,
        amount: unitsToCryptoInput({
            value: amountLimit.amount,
            isAmountInSats,
            decimals: cryptoDecimals,
        }),
    };
};

export const selectBuyFormCanFillAmountLimit = (state: BuyFormSelectorState) =>
    !!selectBuyFormAmountLimit(state);
