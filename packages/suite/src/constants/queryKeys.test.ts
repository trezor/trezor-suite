import { intlQueryKeys } from '@suite/intl';
import { earnStablecoinApiQueryKeys } from '@suite-common/earn-stablecoin-api';
import { earnStakingQueryKeys } from '@suite-common/earn-staking';
import { earnStakingApiQueryKeys } from '@suite-common/earn-staking-api';
import { loggerQueryKeys } from '@suite-common/logger';
import { priceChartQueryKeys } from '@suite-common/price-chart';
import { receiveQueryKeys } from '@suite-common/receive';
import { tradingQueryKeys } from '@suite-common/trading';
import { txSimulationQueryKeys } from '@suite-common/tx-simulation';
import { walletCoreQueryKeys } from '@suite-common/wallet-core';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';

import { queryKeys } from './queryKeys';

const registries = [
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
];

describe('queryKeys', () => {
    // mergeQueryKeys folds registries that share a scope into one entry, which then equals neither.
    it.each(registries.map(registry => [registry._def[0], registry] as const))(
        'exposes the %s registry unmerged under its scope',
        (scope, registry) => {
            expect(queryKeys[scope]).toEqual(registry);
        },
    );

    it('exposes only the merged registries', () => {
        expect(Object.keys(queryKeys)).toHaveLength(registries.length);
    });
});
