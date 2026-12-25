import { getUnixTime, subWeeks } from 'date-fns';

import { type BackendType, isBlockbookBasedNetwork } from '@suite-common/wallet-config';
import type {
    CurrentFiatRatesResult,
    FiatRatesResult,
    HistoricRates,
    TickerId,
    Timestamp,
} from '@suite-common/wallet-types';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import type { BaseCurrencyCode, FiatRatesBySymbol } from '@trezor/blockchain-link-types';
import { asCoinSymbol } from '@trezor/connect-common';
import {
    SCHEDULE_ACTION_ABORTED_ERROR_MESSAGE,
    SCHEDULE_ACTION_DEADLINE_ERROR_MESSAGE,
    SCHEDULE_ACTION_TIMEOUT_ERROR_MESSAGE,
    scheduleAction,
} from '@trezor/utils';

import * as blockbookService from './blockbook';
import { ParallelRequestsCache } from './cache';
import * as coingeckoService from './coingecko';

const CONNECT_FETCH_TIMEOUT = 10_000;

const parallelRequestsCache = new ParallelRequestsCache();

type FiatRatesParams = {
    ticker: TickerId;
    localCurrency: BaseCurrencyCode;
    backendType?: BackendType;
    skipCache?: boolean;
};

const getConnectFiatRatesForTimestamp = async (
    ticker: TickerId,
    timestamps: number[],
    baseCurrencyCode: BaseCurrencyCode,
): Promise<
    | ReturnType<typeof TrezorBlockchain.getFiatRatesForTimestamps>
    | { success: false; payload: null }
> => {
    try {
        return await scheduleAction(
            () =>
                TrezorBlockchain.getFiatRatesForTimestamps({
                    coin: asCoinSymbol(ticker.symbol),
                    token: ticker.tokenAddress,
                    timestamps,
                    currencies: [baseCurrencyCode],
                }),
            {
                timeout: CONNECT_FETCH_TIMEOUT,
            },
        );
    } catch (error) {
        if (
            ('name' in error && error.name === 'AbortError') ||
            !('message' in error) ||
            (error.message !== SCHEDULE_ACTION_TIMEOUT_ERROR_MESSAGE &&
                error.message !== SCHEDULE_ACTION_DEADLINE_ERROR_MESSAGE &&
                error.message !== SCHEDULE_ACTION_ABORTED_ERROR_MESSAGE)
        ) {
            throw error;
        }

        return Promise.resolve({
            success: false,
            payload: null,
        });
    }
};

/**
 * The chosen currency and dollars out of one provider answer, or nothing: a current rate without
 * its dollar rate is no rate. Blockbook answers -1 for a currency it does not know; a rate of zero
 * is an answer, not a gap.
 */
const toCurrentRates = (
    rates: FiatRatesBySymbol | undefined,
    localCurrency: BaseCurrencyCode,
    lastTickerTimestamp: number | undefined,
): CurrentFiatRatesResult | null => {
    const rate = rates?.[localCurrency];
    const usdRate = rates?.usd;

    if (rate === undefined || rate < 0 || usdRate === undefined || usdRate < 0) {
        return null;
    }

    return { rate, usdRate, lastTickerTimestamp: lastTickerTimestamp as Timestamp };
};

const fetchProviderCurrentFiatRates = ({
    ticker,
    localCurrency,
    backendType,
    skipCache,
}: FiatRatesParams): Promise<CurrentFiatRatesResult | null> =>
    parallelRequestsCache.cache(
        ['fetchCurrentFiatRates', ticker.symbol, ticker.tokenAddress, localCurrency],
        async () => {
            // If skipCache is true, skip Blockbook support check and fetch fiat rates
            // directly from Coingecko to ensure up-to-date values.
            if (isBlockbookBasedNetwork(ticker.symbol) && backendType !== 'evm-rpc' && !skipCache) {
                if (backendType !== 'electrum') {
                    const result = await scheduleAction(
                        () =>
                            TrezorBlockchain.getCurrentFiatRates({
                                coin: asCoinSymbol(ticker.symbol),
                                token: ticker.tokenAddress,
                                // Dollars ride along in the same request, so every current rate has them.
                                currencies:
                                    localCurrency === 'usd' ? ['usd'] : [localCurrency, 'usd'],
                            }),
                        { timeout: CONNECT_FETCH_TIMEOUT },
                    );

                    if (!result.success && result.error.message === 'No tickers found!') {
                        const fallbackCoinGeckoResponse =
                            await coingeckoService.fetchCurrentFiatRates(ticker);

                        return toCurrentRates(
                            fallbackCoinGeckoResponse?.rates,
                            localCurrency,
                            fallbackCoinGeckoResponse?.ts,
                        );
                    }

                    if (!result.success) return null;

                    return toCurrentRates(result.payload.rates, localCurrency, result.payload.ts);
                }

                // No currency asked for, so Blockbook answers with all of them, dollars included.
                const blockbookResponse = await blockbookService.fetchCurrentFiatRates('btc');

                if (blockbookResponse)
                    return toCurrentRates(
                        blockbookResponse.rates,
                        localCurrency,
                        blockbookResponse.ts,
                    );
            }

            // CoinGecko answers with every currency it knows, dollars always among them.
            const coingeckoResponse = await coingeckoService.fetchCurrentFiatRates(ticker, {
                skipCache,
            });

            return toCurrentRates(coingeckoResponse?.rates, localCurrency, coingeckoResponse?.ts);
        },
    );

const fetchProviderLastWeekFiatRates = ({
    ticker,
    localCurrency,
    backendType,
}: FiatRatesParams): Promise<FiatRatesResult | null> =>
    parallelRequestsCache.cache(
        ['fetchLastWeekFiatRates', ticker.symbol, ticker.tokenAddress, localCurrency],
        async () => {
            const weekAgoTimestamp = getUnixTime(subWeeks(new Date(), 1));
            const timestamps = [weekAgoTimestamp];

            if (isBlockbookBasedNetwork(ticker.symbol)) {
                if (backendType !== 'electrum') {
                    const result = await getConnectFiatRatesForTimestamp(
                        ticker,
                        timestamps,
                        localCurrency,
                    );

                    if (!result.success) return null;

                    const rate = result.payload.tickers?.[0]?.rates?.[localCurrency];

                    // in case blockbook does not know fiat rate, it returns -1
                    if (!rate || rate < 0) return null;

                    return {
                        rate,
                        lastTickerTimestamp: result.payload.tickers?.[0]?.ts as Timestamp,
                    };
                }

                const blockbookResponse = await blockbookService.fetchLastWeekRates(
                    'btc',
                    localCurrency,
                );

                if (blockbookResponse)
                    return {
                        rate: blockbookResponse.tickers?.[0]?.rates?.[localCurrency],
                        lastTickerTimestamp: blockbookResponse.tickers?.[0]?.ts as Timestamp,
                    };
            }

            const coingeckoResponse = await coingeckoService.fetchLastWeekRates(
                ticker,
                localCurrency,
            );

            if (!coingeckoResponse) {
                return null;
            }

            return {
                rate: coingeckoResponse?.tickers?.[0]?.rates?.[localCurrency],
                lastTickerTimestamp: coingeckoResponse?.tickers?.[0]?.ts as Timestamp,
            };
        },
    );

const getProviderFiatRatesForTimestamps = (
    ticker: TickerId,
    timestamps: number[],
    baseCurrencyCode: BaseCurrencyCode,
    isElectrumBackend: boolean,
    isCoingeckoForced: boolean = false,
): Promise<HistoricRates | null> =>
    parallelRequestsCache.cache(
        [
            'getFiatRatesForTimestamps',
            ticker.symbol,
            ticker?.tokenAddress,
            baseCurrencyCode,
            ...timestamps,
        ],
        async () => {
            if (isBlockbookBasedNetwork(ticker.symbol) && !isCoingeckoForced) {
                if (!isElectrumBackend) {
                    const result = await getConnectFiatRatesForTimestamp(
                        ticker,
                        timestamps,
                        baseCurrencyCode,
                    );

                    if (!result.success) return null;

                    const requestedTickers = result.payload.tickers.map((tick, index) => ({
                        ...tick,
                        ts: timestamps[index] ?? tick.ts,
                    }));

                    // in case blockbook does not know fiat rate, it returns -1
                    const validTickers = requestedTickers.filter(
                        tick => tick.rates[baseCurrencyCode] && tick.rates[baseCurrencyCode] >= 0,
                    );

                    return {
                        ts: new Date().getTime(),
                        symbol: ticker.symbol,
                        tickers: validTickers,
                    };
                }

                const blockbookResponse = await blockbookService.getFiatRatesForTimestamps(
                    'btc',
                    timestamps,
                    baseCurrencyCode,
                );

                if (blockbookResponse) return blockbookResponse;
            }

            const coingeckoResponse = await coingeckoService.getFiatRatesForTimestamps(
                ticker,
                timestamps,
                baseCurrencyCode,
            );

            if (!coingeckoResponse) {
                return null;
            }

            return coingeckoResponse;
        },
    );

const NATIVE_COIN_RATE_IN_ITS_OWN_UNIT = 1;

// A network's own coin priced in its own unit, such as bitcoin in bitcoin, is worth exactly one.
// Providers answer with a market quote a little off one (CoinGecko gave 0.99981), and the send
// form converts the typed amount through it, so 100,000 sat typed in bitcoin became 100,019 sat.
const isNativeCoinInItsOwnUnit = (ticker: TickerId, baseCurrencyCode: BaseCurrencyCode) =>
    !ticker.tokenAddress && ticker.symbol === baseCurrencyCode;

// Only a rate the provider answered with is corrected, so a missing rate, including Blockbook's -1,
// stays missing.
const applyNativeCoinRateOfOne = <T extends { rate?: number }>(
    result: T | null,
    ticker: TickerId,
    baseCurrencyCode: BaseCurrencyCode,
): T | null =>
    result?.rate !== undefined &&
    result.rate >= 0 &&
    isNativeCoinInItsOwnUnit(ticker, baseCurrencyCode)
        ? { ...result, rate: NATIVE_COIN_RATE_IN_ITS_OWN_UNIT }
        : result;

// Blockbook's -1 for a timestamp it has no rate for stays, as it marks a gap, not a rate.
const applyNativeCoinHistoricRatesOfOne = (
    result: HistoricRates | null,
    ticker: TickerId,
    baseCurrencyCode: BaseCurrencyCode,
): HistoricRates | null => {
    if (!result || !isNativeCoinInItsOwnUnit(ticker, baseCurrencyCode)) {
        return result;
    }

    return {
        ...result,
        tickers: result.tickers.map(historicTicker => {
            const rate = historicTicker.rates[baseCurrencyCode];

            if (rate === undefined || rate < 0) {
                return historicTicker;
            }

            return {
                ...historicTicker,
                rates: {
                    ...historicTicker.rates,
                    [baseCurrencyCode]: NATIVE_COIN_RATE_IN_ITS_OWN_UNIT,
                },
            };
        }),
    };
};

export const fetchCurrentFiatRates = async (
    params: FiatRatesParams,
): Promise<CurrentFiatRatesResult | null> =>
    applyNativeCoinRateOfOne(
        await fetchProviderCurrentFiatRates(params),
        params.ticker,
        params.localCurrency,
    );

export const fetchLastWeekFiatRates = async (
    params: FiatRatesParams,
): Promise<FiatRatesResult | null> =>
    applyNativeCoinRateOfOne(
        await fetchProviderLastWeekFiatRates(params),
        params.ticker,
        params.localCurrency,
    );

export const getFiatRatesForTimestamps = async (
    ticker: TickerId,
    timestamps: number[],
    baseCurrencyCode: BaseCurrencyCode,
    isElectrumBackend: boolean,
    isCoingeckoForced: boolean = false,
): Promise<HistoricRates | null> =>
    applyNativeCoinHistoricRatesOfOne(
        await getProviderFiatRatesForTimestamps(
            ticker,
            timestamps,
            baseCurrencyCode,
            isElectrumBackend,
            isCoingeckoForced,
        ),
        ticker,
        baseCurrencyCode,
    );
