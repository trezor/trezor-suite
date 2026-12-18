import { A } from '@mobily/ts-belt';

import {
    type CryptoBaseCurrencyPair,
    type RateTypeWithoutHistoric,
    type TickerId,
    asTimestamp,
} from '@suite-common/wallet-types';
import { getFiatRateKeyFromTicker } from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';

import { type UpdateFiatRatesParams } from './fiatRatesTypes';

const FIAT_RATES_FETCH_CHUNK_SIZE = 4;

/**
 * Fetches rates for one batch of tickers and stores the results, including per-ticker failures.
 * Settles once the batch is stored; may reject when the whole batch fails.
 */
export type UpdateFiatRates = (params: UpdateFiatRatesParams) => Promise<void>;

export type FiatRatesFetcherDeps = {
    updateFiatRates: UpdateFiatRates;
};

export type FiatRatesFetcher = {
    fetchTickers: (
        tickers: readonly TickerId[],
        localCurrency: BaseCurrencyCode,
        rateType: RateTypeWithoutHistoric,
    ) => Promise<void>;
};

export type FiatRatesFetcherDep = {
    fiatRatesFetcher: FiatRatesFetcher;
};

type ScheduledTicker = {
    ticker: TickerId;
    fiatRateKey: CryptoBaseCurrencyPair;
};

export const createFiatRatesFetcher = (deps: FiatRatesFetcherDeps): FiatRatesFetcher => {
    const inFlightKeys: Record<RateTypeWithoutHistoric, Set<CryptoBaseCurrencyPair>> = {
        current: new Set(),
        lastWeek: new Set(),
    };

    const releaseKeys = (
        rateType: RateTypeWithoutHistoric,
        keys: readonly CryptoBaseCurrencyPair[],
    ) => {
        for (const key of keys) {
            inFlightKeys[rateType].delete(key);
        }
    };

    const reservePendingTickers = (
        tickers: readonly TickerId[],
        localCurrency: BaseCurrencyCode,
        rateType: RateTypeWithoutHistoric,
    ): ScheduledTicker[] => {
        const reserved: ScheduledTicker[] = [];

        for (const ticker of tickers) {
            const fiatRateKey = getFiatRateKeyFromTicker(ticker, localCurrency);
            if (inFlightKeys[rateType].has(fiatRateKey)) continue;

            // Reserve synchronously before the first await so concurrent triggers skip this key.
            inFlightKeys[rateType].add(fiatRateKey);
            reserved.push({ ticker, fiatRateKey });
        }

        return reserved;
    };

    const fetchTickers: FiatRatesFetcher['fetchTickers'] = async (
        tickers,
        localCurrency,
        rateType,
    ) => {
        const scheduled = reservePendingTickers(tickers, localCurrency, rateType);

        if (scheduled.length === 0) return;

        // Chunk the fiat rate fetches to avoid overloading the API while leaving
        // app startup non-blocking.
        for (const batch of A.splitEvery(scheduled, FIAT_RATES_FETCH_CHUNK_SIZE)) {
            const batchKeys = batch.map(item => item.fiatRateKey);

            try {
                await deps.updateFiatRates({
                    tickers: batch.map(item => item.ticker),
                    baseCurrencyCode: localCurrency,
                    rateType,
                    fetchAttemptTimestamp: asTimestamp(Date.now()),
                });
            } catch {
                // Best-effort cache warming: updateFiatRates records errors in state,
                // and releasing keys below lets subsequent triggers retry.
            } finally {
                releaseKeys(rateType, batchKeys);
            }
        }
    };

    return { fetchTickers };
};
