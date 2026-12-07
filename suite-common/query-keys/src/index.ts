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

// Named stores keep the declaration from inlining every key's expanded type.
type QueryKeys = {
    earnStablecoinApi: typeof earnStablecoinApiQueryKeys;
    earnStaking: typeof earnStakingQueryKeys;
    earnStakingApi: typeof earnStakingApiQueryKeys;
    logger: typeof loggerQueryKeys;
    priceChart: typeof priceChartQueryKeys;
    receive: typeof receiveQueryKeys;
    trading: typeof tradingQueryKeys;
    txSimulation: typeof txSimulationQueryKeys;
    walletCore: typeof walletCoreQueryKeys;
};

// The single entry point for app code. A feature package uses its own registry instead,
// since importing this package from one that it merges would be a cycle.
export const queryKeys: QueryKeys = mergeQueryKeys(
    earnStablecoinApiQueryKeys,
    earnStakingQueryKeys,
    earnStakingApiQueryKeys,
    loggerQueryKeys,
    priceChartQueryKeys,
    receiveQueryKeys,
    tradingQueryKeys,
    txSimulationQueryKeys,
    walletCoreQueryKeys,
);
