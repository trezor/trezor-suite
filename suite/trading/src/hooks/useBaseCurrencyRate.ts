import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import {
    type FiatRatesRootState,
    selectBaseCurrency,
    selectFiatRatesByFiatRateKey,
    useMissingRateTickersQuery,
} from '@suite-common/wallet-core';
import { type TickerId } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';

const NO_MISSING_TICKERS: TickerId[] = [];

export const useBaseCurrencyRate = (ticker: TickerId | undefined) => {
    const baseCurrency = useSelector(selectBaseCurrency);
    const rate = useSelector((state: FiatRatesRootState) =>
        ticker
            ? selectFiatRatesByFiatRateKey(
                  state,
                  getFiatRateKey(ticker.symbol, baseCurrency, ticker.tokenAddress),
                  'current',
              )?.rate
            : undefined,
    );

    const missingRateTickers = useMemo(
        () => (ticker && rate === undefined ? [ticker] : NO_MISSING_TICKERS),
        [ticker, rate],
    );

    useMissingRateTickersQuery({ missingRateTickers, baseCurrencyCode: baseCurrency });

    return rate;
};
