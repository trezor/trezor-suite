import { A } from '@mobily/ts-belt';

import {
    type Account,
    type CryptoBaseCurrencyPair,
    type RateTypeWithoutHistoric,
    type TickerId,
    type Timestamp,
    asTimestamp,
} from '@suite-common/wallet-types';
import { getFiatRateKeyFromTicker } from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type Getter } from '@trezor/dependency-injection';

import { type UpdateFiatRatesParams } from './fiatRatesTypes';

const FIAT_RATES_FETCH_CHUNK_SIZE = 4;

/** Dispatches and unwraps `updateFiatRatesThunk` for a batch of tickers. */
export type UpdateFiatRates = (params: UpdateFiatRatesParams) => Promise<unknown>;

export type FiatRatesCoordinatorDeps = {
    defaultRateTypes: readonly RateTypeWithoutHistoric[];
    getTickersToBeUpdated: Getter<
        [
            currentTimestamp: Timestamp,
            localCurrency: BaseCurrencyCode,
            rateType: RateTypeWithoutHistoric,
        ],
        TickerId[]
    >;
    getAccountTickersToBeUpdated: Getter<
        [
            account: Account,
            currentTimestamp: Timestamp,
            localCurrency: BaseCurrencyCode,
            rateType: RateTypeWithoutHistoric,
        ],
        TickerId[]
    >;
    updateFiatRates: UpdateFiatRates;
};

export type RequestAccountFiatRatesParams = {
    account: Account;
    localCurrency: BaseCurrencyCode;
    rateType?: RateTypeWithoutHistoric;
};

export type RequestWalletFiatRatesParams = {
    localCurrency: BaseCurrencyCode;
    rateType?: RateTypeWithoutHistoric;
};

export type FiatRatesCoordinator = {
    requestAccountRates: (params: RequestAccountFiatRatesParams) => Promise<void>;
    requestWalletRates: (params: RequestWalletFiatRatesParams) => Promise<void>;
};

export type FiatRatesCoordinatorDep = {
    fiatRatesCoordinator: FiatRatesCoordinator;
};

type ScheduledTicker = {
    ticker: TickerId;
    fiatRateKey: CryptoBaseCurrencyPair;
};

export const createFiatRatesCoordinator = (
    deps: FiatRatesCoordinatorDeps,
): FiatRatesCoordinator => {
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

    const fetchTickers = async (
        tickers: readonly TickerId[],
        localCurrency: BaseCurrencyCode,
        rateType: RateTypeWithoutHistoric,
    ): Promise<void> => {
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

    const requestAccountRates: FiatRatesCoordinator['requestAccountRates'] = async ({
        account,
        localCurrency,
        rateType,
    }) => {
        const targetRateTypes = rateType ? [rateType] : deps.defaultRateTypes;

        await Promise.all(
            targetRateTypes.map(type =>
                fetchTickers(
                    deps.getAccountTickersToBeUpdated(
                        account,
                        asTimestamp(Date.now()),
                        localCurrency,
                        type,
                    ),
                    localCurrency,
                    type,
                ),
            ),
        );
    };

    const requestWalletRates: FiatRatesCoordinator['requestWalletRates'] = async ({
        localCurrency,
        rateType,
    }) => {
        const targetRateTypes = rateType ? [rateType] : deps.defaultRateTypes;

        await Promise.all(
            targetRateTypes.map(type =>
                fetchTickers(
                    deps.getTickersToBeUpdated(asTimestamp(Date.now()), localCurrency, type),
                    localCurrency,
                    type,
                ),
            ),
        );
    };

    return {
        requestAccountRates,
        requestWalletRates,
    };
};
