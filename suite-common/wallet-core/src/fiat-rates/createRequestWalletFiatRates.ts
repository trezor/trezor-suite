import {
    type RateTypeWithoutHistoric,
    type TickerId,
    type Timestamp,
    asTimestamp,
} from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type Getter } from '@trezor/dependency-injection';

import { type FiatRatesFetcherDep, fetchTickersPerRateType } from './createFiatRatesFetcher';

export type RequestWalletFiatRatesDeps = FiatRatesFetcherDep & {
    defaultRateTypes: readonly RateTypeWithoutHistoric[];
    getBaseCurrency: Getter<[], BaseCurrencyCode>;
    getTickersToBeUpdated: Getter<
        [
            currentTimestamp: Timestamp,
            localCurrency: BaseCurrencyCode,
            rateType: RateTypeWithoutHistoric,
        ],
        TickerId[]
    >;
};

export type RequestWalletFiatRatesParams = {
    /** Defaults to the base currency in the store. */
    localCurrency?: BaseCurrencyCode;
    rateType?: RateTypeWithoutHistoric;
};

export type RequestWalletFiatRates = (params?: RequestWalletFiatRatesParams) => Promise<void>;

export const createRequestWalletFiatRates =
    (deps: RequestWalletFiatRatesDeps): RequestWalletFiatRates =>
    (params = {}) => {
        const localCurrency = params.localCurrency ?? deps.getBaseCurrency();

        return fetchTickersPerRateType({
            fiatRatesFetcher: deps.fiatRatesFetcher,
            rateTypes: params.rateType ? [params.rateType] : deps.defaultRateTypes,
            localCurrency,
            getTickers: type =>
                deps.getTickersToBeUpdated(asTimestamp(Date.now()), localCurrency, type),
        });
    };
