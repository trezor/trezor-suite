// One registry per scope: each name must equal its registry's scope, which `queryKeys` checks.
export { intlQueryKeys as intl } from '@suite/intl';
export { earnStablecoinApiQueryKeys as earnStablecoinApi } from '@suite-common/earn-stablecoin-api';
export { earnStakingQueryKeys as earnStaking } from '@suite-common/earn-staking';
export { earnStakingApiQueryKeys as earnStakingApi } from '@suite-common/earn-staking-api';
export { loggerQueryKeys as logger } from '@suite-common/logger';
export { priceChartQueryKeys as priceChart } from '@suite-common/price-chart';
export { receiveQueryKeys as receive } from '@suite-common/receive';
export { tradingQueryKeys as trading } from '@suite-common/trading';
export { txSimulationQueryKeys as txSimulation } from '@suite-common/tx-simulation';
export { walletCoreQueryKeys as walletCore } from '@suite-common/wallet-core';
export { suiteQueryKeys as suite } from './suite/queryKeys';
