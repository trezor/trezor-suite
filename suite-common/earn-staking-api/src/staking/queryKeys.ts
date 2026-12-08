import { createQueryKeys } from '@suite-common/react-query';
import type { Account, AccountDescriptor, AccountKey } from '@suite-common/wallet-types';

import { type StakingStatsNetworkSymbol, getSolanaRewardsTotal } from './services';

export const earnStakingApiQueryKeys = createQueryKeys('earnStakingApi', {
    solanaRewardsTotal: (symbol: Account['symbol'], descriptor: AccountDescriptor) => ({
        queryKey: [symbol, descriptor],
        queryFn: async () => {
            const { total } = await getSolanaRewardsTotal({ routeParams: { address: descriptor } });

            return total;
        },
        staleTime: 1000 * 60 * 60, // 1 hour
    }),
    solanaRewards: (
        symbol: Account['symbol'],
        descriptor: AccountDescriptor,
        offset: number,
        limit: number,
    ) => [symbol, descriptor, offset, limit],
    validatorsQueue: (accountKey: AccountKey | undefined, timestamp: number | undefined) => [
        accountKey,
        timestamp,
    ],
    tronStakingStats: null,
    stakingStats: (networkSymbol: StakingStatsNetworkSymbol) => [networkSymbol],
    stakingValidatorsQueue: (timestamp: number | undefined) => [timestamp],
    stakingCardanoPools: (limit: number | undefined, offset: number | undefined) => [limit, offset],
});
