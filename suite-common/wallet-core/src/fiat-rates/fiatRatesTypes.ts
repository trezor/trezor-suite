import {
    type CurrentRatesByKey,
    type RateTypeWithoutHistoric,
    type RatesByKey,
    type RatesByTimestamps,
    type TickerId,
    type Timestamp,
} from '@suite-common/wallet-types';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';

export type FiatRatesState = {
    current: CurrentRatesByKey;
    lastWeek: RatesByKey;
    historic: RatesByTimestamps;
};

export type FiatRatesRootState = {
    wallet: {
        fiat: FiatRatesState;
    };
};

export type UpdateFiatRatesParams = {
    tickers: TickerId[];
    baseCurrencyCode: BaseCurrencyCode;
    fetchAttemptTimestamp: Timestamp;
    rateType: RateTypeWithoutHistoric;
    forceFetchToken?: boolean;
    skipCache?: boolean;
};
