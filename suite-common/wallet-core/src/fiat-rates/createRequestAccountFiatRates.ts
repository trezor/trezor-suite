import {
    type Account,
    type RateTypeWithoutHistoric,
    type TickerId,
    type Timestamp,
    asTimestamp,
} from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type Getter } from '@trezor/dependency-injection';

import { type FiatRatesFetcherDep } from './createFiatRatesFetcher';

export type RequestAccountFiatRatesDeps = FiatRatesFetcherDep & {
    defaultRateTypes: readonly RateTypeWithoutHistoric[];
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
    localCurrency: BaseCurrencyCode;
    rateType?: RateTypeWithoutHistoric;
};

export type RequestAccountFiatRates = (params: RequestAccountFiatRatesParams) => Promise<void>;

export const createRequestAccountFiatRates =
    (deps: RequestAccountFiatRatesDeps): RequestAccountFiatRates =>
    async ({ account, localCurrency, rateType }) => {
        const targetRateTypes = rateType ? [rateType] : deps.defaultRateTypes;

        await Promise.all(
            targetRateTypes.map(type =>
                deps.fiatRatesFetcher.fetchTickers(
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
