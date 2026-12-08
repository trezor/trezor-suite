import { createQueryKeys } from '@suite-common/react-query';
import type { AccountDescriptor, AccountKey } from '@suite-common/wallet-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

import {
    type StakingStatsNetworkSymbol,
    getCardanoPools,
    getEthereumValidatorsQueue,
    getSolanaRewardsHistory,
    getSolanaRewardsTotal,
    getStakingStats,
    getTronStakingStats,
} from './services';

export const earnStakingApiQueryKeys = createQueryKeys('earnStakingApi', {
    solanaRewardsTotal: (symbol: NetworkSymbol, descriptor: AccountDescriptor) => ({
        queryKey: [symbol, descriptor],
        queryFn: async () => {
            const { total } = await getSolanaRewardsTotal({ routeParams: { address: descriptor } });

            return total;
        },
        staleTime: 1000 * 60 * 60, // 1 hour
    }),
    solanaRewards: (
        symbol: NetworkSymbol,
        descriptor: AccountDescriptor,
        offset: number,
        limit: number,
    ) => ({
        queryKey: [symbol, descriptor, offset, limit],
        queryFn: () =>
            getSolanaRewardsHistory({
                routeParams: { address: descriptor },
                params: { limit, offset },
            }),
        staleTime: 1000 * 60 * 60, // 1 hour
    }),
    validatorsQueue: (accountKey: AccountKey | undefined, timestamp: number | undefined) => ({
        queryKey: [accountKey, timestamp],
        queryFn: () => getEthereumValidatorsQueue({ params: { timestamp } }),
        staleTime: 60 * 1000, // 1 minute
    }),
    tronStakingStats: {
        // The staking product info shares this key, so leaving the signal unread keeps an unmount
        // from cancelling its request.
        queryFn: () => getTronStakingStats(),
        staleTime: 5 * 60 * 1000, // 5 minutes
    },
    stakingStats: (networkSymbol: StakingStatsNetworkSymbol) => ({
        queryKey: [networkSymbol],
        queryFn: () => getStakingStats({ routeParams: { networkSymbol } }),
    }),
    stakingValidatorsQueue: (timestamp: number | undefined) => ({
        queryKey: [timestamp],
        queryFn: () => getEthereumValidatorsQueue({ params: { timestamp } }),
    }),
    stakingCardanoPools: (limit: number | undefined, offset: number | undefined) => ({
        queryKey: [limit, offset],
        queryFn: () => getCardanoPools({ params: { limit, offset } }),
    }),
});
