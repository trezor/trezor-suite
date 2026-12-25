import { selectBaseCurrency } from '@suite-common/wallet-core';

import {
    type BuyFormSelectorState,
    selectBuyFormAmount,
    selectBuyFormAmountInCrypto,
    selectBuyFormBaseCurrencyAmount,
    selectBuyFormFiatCurrency,
} from './buyFormSelectors';

// With the amount in crypto the base currency amount needs no quote.
// TODO(native-sync): with isOtcAvailable, replace the fiat limit check in suite-native-app/module-trading/src/components/concierge/ConciergeAlert.tsx once the native buy form uses this slice
export const selectBuyFormOtcFiatAmount = (state: BuyFormSelectorState) =>
    selectBuyFormAmountInCrypto(state)
        ? selectBuyFormBaseCurrencyAmount(state, undefined)
        : selectBuyFormAmount(state);

export const selectBuyFormOtcFiatCurrency = (state: BuyFormSelectorState): string =>
    selectBuyFormAmountInCrypto(state)
        ? selectBaseCurrency(state)
        : selectBuyFormFiatCurrency(state);
