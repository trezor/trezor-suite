import { intlQueryKeys } from '@suite/intl';
import { earnStablecoinApiQueryKeys } from '@suite-common/earn-stablecoin-api';
import { earnStakingQueryKeys } from '@suite-common/earn-staking';
import { earnStakingApiQueryKeys } from '@suite-common/earn-staking-api';
import { loggerQueryKeys } from '@suite-common/logger';
import { priceChartQueryKeys } from '@suite-common/price-chart';
import { mergeQueryKeys } from '@suite-common/react-query';
import { receiveQueryKeys } from '@suite-common/receive';
import { tradingQueryKeys } from '@suite-common/trading';
import { txSimulationQueryKeys } from '@suite-common/tx-simulation';
import { walletCoreQueryKeys } from '@suite-common/wallet-core';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';

// Named registries keep the declaration from inlining every key's expanded type.
type QueryKeys = {
    earnStablecoinApi: typeof earnStablecoinApiQueryKeys;
    earnStaking: typeof earnStakingQueryKeys;
    earnStakingApi: typeof earnStakingApiQueryKeys;
    intl: typeof intlQueryKeys;
    logger: typeof loggerQueryKeys;
    priceChart: typeof priceChartQueryKeys;
    receive: typeof receiveQueryKeys;
    suite: typeof suiteQueryKeys;
    trading: typeof tradingQueryKeys;
    txSimulation: typeof txSimulationQueryKeys;
    walletCore: typeof walletCoreQueryKeys;
};

// The app's single entry point for every query key. Feature packages use their own registry
// instead, since this module imports them.
export const queryKeys: QueryKeys = mergeQueryKeys(
    earnStablecoinApiQueryKeys,
    earnStakingQueryKeys,
    earnStakingApiQueryKeys,
    intlQueryKeys,
    loggerQueryKeys,
    priceChartQueryKeys,
    receiveQueryKeys,
    suiteQueryKeys,
    tradingQueryKeys,
    txSimulationQueryKeys,
    walletCoreQueryKeys,
);
