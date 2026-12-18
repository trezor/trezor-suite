import {
    type CryptoBaseCurrencyPair,
    type RateTypeWithoutHistoric,
    type TickerId,
    asTimestamp,
} from '@suite-common/wallet-types';
import { getFiatRateKeyFromTicker } from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { arrayChunk } from '@trezor/utils';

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

export type FetchTickersParams = {
    tickers: readonly TickerId[];
    localCurrency: BaseCurrencyCode;
    rateType: RateTypeWithoutHistoric;
};

export type FiatRatesFetcher = {
    fetchTickers: (params: FetchTickersParams) => Promise<void>;
};

export type FiatRatesFetcherDep = {
    fiatRatesFetcher: FiatRatesFetcher;
};

type ScheduledTicker = {
    ticker: TickerId;
    fiatRateKey: CryptoBaseCurrencyPair;
};

export const createFiatRatesFetcher = (deps: FiatRatesFetcherDeps): FiatRatesFetcher => {
    // Reserves keys this fetcher has queued but not sent yet, which have no `isLoading` in state.
    // Callers filter out keys that are already `isLoading` in state, which covers requests sent
    // directly via updateFiatRatesThunk, outside this fetcher. Neither check replaces the other.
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

    const reservePendingTickers = ({
        tickers,
        localCurrency,
        rateType,
    }: FetchTickersParams): ScheduledTicker[] => {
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

    const fetchTickers: FiatRatesFetcher['fetchTickers'] = async params => {
        const { localCurrency, rateType } = params;
        const scheduled = reservePendingTickers(params);

        if (scheduled.length === 0) return;

        // Chunk the fiat rate fetches to avoid overloading the API while leaving
        // app startup non-blocking.
        for (const batch of arrayChunk(scheduled, FIAT_RATES_FETCH_CHUNK_SIZE)) {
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

export type FetchTickersPerRateTypeParams = {
    fiatRatesFetcher: FiatRatesFetcher;
    rateTypes: readonly RateTypeWithoutHistoric[];
    localCurrency: BaseCurrencyCode;
    getTickers: (rateType: RateTypeWithoutHistoric) => readonly TickerId[];
};

/** Fetches, for each rate type, the tickers `getTickers` selects for it. */
export const fetchTickersPerRateType = async ({
    fiatRatesFetcher,
    rateTypes,
    localCurrency,
    getTickers,
}: FetchTickersPerRateTypeParams) => {
    await Promise.all(
        rateTypes.map(rateType =>
            fiatRatesFetcher.fetchTickers({
                tickers: getTickers(rateType),
                localCurrency,
                rateType,
            }),
        ),
    );
};
