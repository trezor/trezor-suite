import {
    type QueryClient,
    type QueryClientDep,
    type QueryExecuteOptions,
    SILENT_QUERY_META,
    createQueryWithSignal,
} from '@suite-common/react-query';

import { earnStakingApiQueryKeys } from '../queryKeys';
import {
    getCardanoPools,
    getEthereumValidatorsQueue,
    getStakingStats,
    getTronStakingStats,
} from '../services';

/**
 * The staking product info query around these requests decides when its info is stale,
 * retries, fetches offline and reports failures,
 * so a request is shared only while it is in flight, keeps no response once settled
 * and does none of that on its own.
 * The query functions leave the query's abort signal unread: a hook observing the same key
 * would otherwise cancel the shared request when its last observer leaves mid-fetch.
 */
const SHARED_REQUEST_QUERY_OPTIONS = {
    staleTime: 0,
    gcTime: 0,
    retry: false,
    networkMode: 'always',
    meta: SILENT_QUERY_META,
} satisfies Partial<QueryExecuteOptions>;

const createStakingStatsQuery =
    (queryClient: QueryClient): typeof getStakingStats =>
    ({ routeParams, signal }) =>
        createQueryWithSignal(queryClient, {
            ...SHARED_REQUEST_QUERY_OPTIONS,
            signal,
            ...earnStakingApiQueryKeys.stakingStats(routeParams.networkSymbol),
            queryFn: ({ queryKey: [, , networkSymbol] }) =>
                getStakingStats({ routeParams: { networkSymbol } }),
        });

const createEthereumValidatorsQueueQuery =
    (queryClient: QueryClient): typeof getEthereumValidatorsQueue =>
    ({ params, signal } = {}) =>
        createQueryWithSignal(queryClient, {
            ...SHARED_REQUEST_QUERY_OPTIONS,
            signal,
            ...earnStakingApiQueryKeys.stakingValidatorsQueue(params?.timestamp ?? undefined),
            queryFn: ({ queryKey: [, , timestamp] }) =>
                getEthereumValidatorsQueue({ params: { timestamp } }),
        });

const createCardanoPoolsQuery =
    (queryClient: QueryClient): typeof getCardanoPools =>
    ({ params, signal } = {}) =>
        createQueryWithSignal(queryClient, {
            ...SHARED_REQUEST_QUERY_OPTIONS,
            signal,
            ...earnStakingApiQueryKeys.stakingCardanoPools(
                params?.limit,
                params?.offset ?? undefined,
            ),
            queryFn: ({ queryKey: [, , limit, offset] }) =>
                getCardanoPools({ params: { limit, offset } }),
        });

const createTronStakingStatsQuery =
    (queryClient: QueryClient): typeof getTronStakingStats =>
    ({ signal } = {}) =>
        createQueryWithSignal(queryClient, {
            ...SHARED_REQUEST_QUERY_OPTIONS,
            signal,
            queryKey: earnStakingApiQueryKeys.tronStakingStats.queryKey,
            queryFn: () => getTronStakingStats(),
        });

export const createEthereumStakingApi = ({ queryClient }: QueryClientDep) => ({
    getStakingStats: createStakingStatsQuery(queryClient),
    getEthereumValidatorsQueue: createEthereumValidatorsQueueQuery(queryClient),
});

export type EthereumStakingApi = ReturnType<typeof createEthereumStakingApi>;

export const createSolanaStakingApi = ({ queryClient }: QueryClientDep) => ({
    getStakingStats: createStakingStatsQuery(queryClient),
});

export type SolanaStakingApi = ReturnType<typeof createSolanaStakingApi>;

export const createCardanoStakingApi = ({ queryClient }: QueryClientDep) => ({
    getCardanoPools: createCardanoPoolsQuery(queryClient),
});

export type CardanoStakingApi = ReturnType<typeof createCardanoStakingApi>;

export const createTronStakingApi = ({ queryClient }: QueryClientDep) => ({
    getTronStakingStats: createTronStakingStatsQuery(queryClient),
});

export type TronStakingApi = ReturnType<typeof createTronStakingApi>;
