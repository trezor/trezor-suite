import { selectBaseCurrency } from '@suite-common/wallet-core';

import {
    type SellFormSelectorState,
    selectSellFormAmount,
    selectSellFormAmountInCrypto,
    selectSellFormBaseCurrencyAmount,
    selectSellFormFiatCurrency,
} from './sellFormSelectors';

// With the amount in crypto the base currency amount needs no quote.
export const selectSellFormOtcFiatAmount = (state: SellFormSelectorState) =>
    selectSellFormAmountInCrypto(state)
        ? selectSellFormBaseCurrencyAmount(state, undefined)
        : selectSellFormAmount(state);

export const selectSellFormOtcFiatCurrency = (state: SellFormSelectorState): string =>
    selectSellFormAmountInCrypto(state)
        ? selectBaseCurrency(state)
        : selectSellFormFiatCurrency(state);
