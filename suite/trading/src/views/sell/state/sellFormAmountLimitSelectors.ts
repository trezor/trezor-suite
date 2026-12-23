import {
    type SellFormSelectorState,
    type TradingAmountErrorLimit,
    getTradingAmountErrorLimit,
    selectSellFormAmountError,
    selectSellFormValidationContext,
    unitsToCryptoInput,
} from '@suite-common/trading';

export const selectSellFormAmountLimit = (
    state: SellFormSelectorState,
): TradingAmountErrorLimit | undefined => {
    const error = selectSellFormAmountError(state);
    const amountLimit = error && getTradingAmountErrorLimit(error);

    if (amountLimit?.amountType !== 'crypto') {
        return amountLimit;
    }

    const { cryptoDecimals, isAmountInSats } = selectSellFormValidationContext(state);

    return {
        ...amountLimit,
        amount: unitsToCryptoInput({
            value: amountLimit.amount,
            isAmountInSats,
            decimals: cryptoDecimals,
        }),
    };
};
