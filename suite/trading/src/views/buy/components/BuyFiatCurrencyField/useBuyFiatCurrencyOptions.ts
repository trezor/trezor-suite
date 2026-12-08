import { type FiatCurrencyCode } from 'invity-api';

import { selectTradingBuyInfo } from '@suite-common/trading';

import { useBuyFormSelector } from '../../hooks/useBuyFormSelector';

const EMPTY_FIAT_CURRENCIES: FiatCurrencyCode[] = [];

export const useBuyFiatCurrencyOptions = () => {
    const supportedFiatCurrencies =
        useBuyFormSelector(selectTradingBuyInfo)?.supportedFiatCurrencies;

    return supportedFiatCurrencies ? Array.from(supportedFiatCurrencies) : EMPTY_FIAT_CURRENCIES;
};
