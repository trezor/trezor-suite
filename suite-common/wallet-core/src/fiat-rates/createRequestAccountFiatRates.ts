import {
    type Account,
    type RateTypeWithoutHistoric,
    type TickerId,
    type Timestamp,
    asTimestamp,
} from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type Getter } from '@trezor/dependency-injection';

import { type FiatRatesFetcherDep, fetchTickersPerRateType } from './createFiatRatesFetcher';

export type RequestAccountFiatRatesDeps = FiatRatesFetcherDep & {
    defaultRateTypes: readonly RateTypeWithoutHistoric[];
    getBaseCurrency: Getter<[], BaseCurrencyCode>;
    getAccountTickersToBeUpdated: Getter<
        [
            account: Account,
            currentTimestamp: Timestamp,
            localCurrency: BaseCurrencyCode,
            rateType: RateTypeWithoutHistoric,
        ],
        TickerId[]
    >;
};

export type RequestAccountFiatRatesParams = {
    account: Account;
};

export type RequestAccountFiatRates = (params: RequestAccountFiatRatesParams) => Promise<void>;

export const createRequestAccountFiatRates =
    (deps: RequestAccountFiatRatesDeps): RequestAccountFiatRates =>
    ({ account }) => {
        const localCurrency = deps.getBaseCurrency();

        return fetchTickersPerRateType({
            fiatRatesFetcher: deps.fiatRatesFetcher,
            rateTypes: deps.defaultRateTypes,
            localCurrency,
            getTickers: rateType =>
                deps.getAccountTickersToBeUpdated(
                    account,
                    asTimestamp(Date.now()),
                    localCurrency,
                    rateType,
                ),
        });
    };
