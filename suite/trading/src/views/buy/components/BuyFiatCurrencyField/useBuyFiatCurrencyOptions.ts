import { type FiatCurrencyCode } from 'invity-api';

import { useTradingSupportedFiatCurrenciesByTradeType } from '@suite-common/trading';

const EMPTY_FIAT_CURRENCIES: FiatCurrencyCode[] = [];

export const useBuyFiatCurrencyOptions = () => {
    const supportedFiatCurrencies = useTradingSupportedFiatCurrenciesByTradeType('buy');

    return supportedFiatCurrencies ? Array.from(supportedFiatCurrencies) : EMPTY_FIAT_CURRENCIES;
};
