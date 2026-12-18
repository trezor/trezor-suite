import {
    type RateTypeWithoutHistoric,
    type TickerId,
    type Timestamp,
    asTimestamp,
} from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type Getter } from '@trezor/dependency-injection';

const FIAT_RATES_FETCH_CHUNK_SIZE = 4;

export type UpdateFiatRatesParams = {
    tickers: TickerId[];
    baseCurrencyCode: BaseCurrencyCode;
    fetchAttemptTimestamp: Timestamp;
    rateType: RateTypeWithoutHistoric;
};

/** Dispatches and unwraps `updateFiatRatesThunk` for a batch of tickers. */
export type UpdateFiatRates = (params: UpdateFiatRatesParams) => Promise<unknown>;

export type FiatRatesCoordinatorDeps = {
    getTickersToBeUpdated: Getter<
        [
            currentTimestamp: Timestamp,
            localCurrency: BaseCurrencyCode,
            rateType: RateTypeWithoutHistoric,
        ],
        TickerId[]
    >;
    updateFiatRates: UpdateFiatRates;
};

export type RequestWalletFiatRatesParams = {
    localCurrency: BaseCurrencyCode;
    rateType: RateTypeWithoutHistoric;
};

export type FiatRatesCoordinator = {
    requestWalletRates: (params: RequestWalletFiatRatesParams) => void;
};

export type FiatRatesCoordinatorDep = {
    fiatRatesCoordinator: FiatRatesCoordinator;
};

export const createFiatRatesCoordinator = (
    deps: FiatRatesCoordinatorDeps,
): FiatRatesCoordinator => {
    const requestWalletRates: FiatRatesCoordinator['requestWalletRates'] = ({
        localCurrency,
        rateType,
    }) => {
        const currentTimestamp = asTimestamp(Date.now());
        const tickers = deps.getTickersToBeUpdated(currentTimestamp, localCurrency, rateType);

        if (tickers.length === 0) return;

        // Chunk the fiat rate fetches to avoid overloading the API while leaving
        // app startup non-blocking.
        const tickerChunks = Array.from(
            { length: Math.ceil(tickers.length / FIAT_RATES_FETCH_CHUNK_SIZE) },
            (_, i) =>
                tickers.slice(
                    i * FIAT_RATES_FETCH_CHUNK_SIZE,
                    (i + 1) * FIAT_RATES_FETCH_CHUNK_SIZE,
                ),
        );

        tickerChunks.reduce<Promise<unknown>>(
            (chain, chunk) =>
                chain.then(() =>
                    deps.updateFiatRates({
                        tickers: chunk,
                        baseCurrencyCode: localCurrency,
                        rateType,
                        fetchAttemptTimestamp: asTimestamp(Date.now()),
                    }),
                ),
            Promise.resolve(),
        );
    };

    return {
        requestWalletRates,
    };
};

export const injectFiatRatesCoordinator = (
    services: FiatRatesCoordinatorDep,
): FiatRatesCoordinatorDep => ({
    fiatRatesCoordinator: services.fiatRatesCoordinator,
});
