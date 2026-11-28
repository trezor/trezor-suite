import { useMemo } from 'react';

import { type FiatCurrencyCode } from 'invity-api';

import { selectTradingBuyInfo } from '@suite-common/trading';

import { useBuyFormValue } from '../../hooks/useBuyFormValue';

const EMPTY_FIAT_CURRENCIES: FiatCurrencyCode[] = [];

export const useBuyFiatCurrencyOptions = () => {
    const supportedFiatCurrencies = useBuyFormValue(selectTradingBuyInfo)?.supportedFiatCurrencies;

    return useMemo(
        () =>
            supportedFiatCurrencies ? Array.from(supportedFiatCurrencies) : EMPTY_FIAT_CURRENCIES,
        [supportedFiatCurrencies],
    );
};
