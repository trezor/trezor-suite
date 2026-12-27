import { toTokenAddress } from '@suite-common/tokens';
import {
    type CryptoBaseCurrencyPair,
    type RatesByTimestamps,
    asTimestamp,
} from '@suite-common/wallet-types';
import { getFiatRateKey, roundTimestampToNearestPastHour } from '@suite-common/wallet-utils';
import { type BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { BigNumber } from '@trezor/utils';

import { type FlowFiatLookup } from './monthlyFlowUtils';

type TodayRate = {
    rate?: number;
};

type CreateFlowFiatLookupParams = {
    historicRates: RatesByTimestamps | undefined;
    currentRates: Record<CryptoBaseCurrencyPair, TodayRate> | undefined;
    baseCurrencyCode: BaseCurrencyCode;
};

/**
 * Values an amount at the rate of the hour its transaction was mined in, which is what the
 * transaction rows show. Suite loads those rates with the transactions; until one has arrived, and
 * for a pending transaction, today's rate stands in.
 */
export const createFlowFiatLookup =
    ({
        historicRates,
        currentRates,
        baseCurrencyCode,
    }: CreateFlowFiatLookupParams): FlowFiatLookup =>
    ({ networkSymbol, contractAddress, amount }, blockTime) => {
        const fiatRateKey = getFiatRateKey(
            networkSymbol,
            baseCurrencyCode,
            contractAddress === undefined ? undefined : toTokenAddress(contractAddress),
        );
        const historicRate =
            blockTime === undefined
                ? undefined
                : historicRates?.[fiatRateKey]?.[
                      roundTimestampToNearestPastHour(asTimestamp(blockTime))
                  ];
        const rate = historicRate ?? currentRates?.[fiatRateKey]?.rate;

        return rate === undefined || rate === 0 ? undefined : new BigNumber(amount).times(rate);
    };
