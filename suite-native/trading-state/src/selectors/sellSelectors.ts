import {
    type TradingPaymentMethodProps,
    type TradingSellCatalog,
    getCurrencyLabel,
    getDefaultCountrySubdivision,
    getTradingQuotesByPaymentMethod,
    nonSanctionedRegional,
    selectTradingCoins,
    selectTradingSellAccountKey,
    selectValidTradingSellQuotes,
} from '@suite-common/trading';
import {
    type AccountsRootState,
    selectAccountByKey,
    selectBaseCurrency,
} from '@suite-common/wallet-core';
import { type FiatCurrencyItem, type SellFormValues } from '@suite-native/trading-types';

import { getDefaultFiatCurrency } from '../utils';
import {
    selectTradingResidenceCountry,
    selectTradingResidenceCountrySubdivision,
} from './residenceSelectors';
import {
    type TradingRootState,
    createMemoizedSelector,
    createMemoizedSelectorWithWalletSettings,
} from '../reducers';

export const getSellSupportedFiatCurrencyItems = (
    sellCatalog: TradingSellCatalog,
): FiatCurrencyItem[] =>
    Array.from(sellCatalog.supportedFiatCurrencies, code => ({
        value: code,
        displayValue: code.toUpperCase(),
        label: getCurrencyLabel(code),
    }));

export const selectSellFormDefaultValues = createMemoizedSelectorWithWalletSettings(
    [
        (_: TradingRootState, sellCatalog: TradingSellCatalog | undefined) => sellCatalog,
        selectTradingCoins,
        selectTradingResidenceCountry,
        selectTradingResidenceCountrySubdivision,
        selectBaseCurrency,
    ],
    (sellCatalog, coins, residenceCountry, residenceCountrySubdivision, baseCurrency) => {
        if (!sellCatalog || !coins) {
            return {};
        }

        const country = residenceCountry ?? sellCatalog.country;

        const fiatCurrency = getDefaultFiatCurrency({
            baseCurrency,
            supportedFiatCurrencies: sellCatalog.supportedFiatCurrencies,
            suggestedFiatCurrency: sellCatalog.suggestedFiatCurrency,
        });
        const countryDefaultValue =
            nonSanctionedRegional.getCountryOptionWithWorldwideFallback(country);

        const countrySubdivisionDefaultValue = getDefaultCountrySubdivision(
            residenceCountrySubdivision,
            countryDefaultValue.value,
        );

        return {
            fiatCurrency,
            country: countryDefaultValue,
            countrySubdivision: countrySubdivisionDefaultValue,
            amountInCrypto: false,
        } as Partial<SellFormValues>;
    },
);

export const selectSellSelectedSendAccount = (state: TradingRootState & AccountsRootState) => {
    const tradingAccountKey = selectTradingSellAccountKey(state);

    return selectAccountByKey(state, tradingAccountKey) ?? undefined;
};

export const selectSellQuotesByPaymentMethod = createMemoizedSelector(
    [
        selectValidTradingSellQuotes,
        (_: TradingRootState, paymentMethod: TradingPaymentMethodProps | undefined) =>
            paymentMethod,
    ],
    (quotes, paymentMethod) => ({
        fixed: paymentMethod ? getTradingQuotesByPaymentMethod<'sell'>(quotes, paymentMethod) : [],
    }),
);
