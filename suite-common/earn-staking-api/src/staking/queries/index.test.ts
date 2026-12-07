import {
    QueryClient,
    type QueryKey,
    QueryObserver,
    createQueryClient,
} from '@suite-common/react-query';
import { createDeferred } from '@trezor/utils';

import { defaultEarnStakingWorkerBaseUrl, earnStakingWorkerBaseUrl } from '../../context';
import { earnStakingApiQueryKeys } from '../queryKeys';
import { getTronStakingStats } from '../services';

import {
    createCardanoStakingApi,
    createEthereumStakingApi,
    createSolanaStakingApi,
    createTronStakingApi,
} from './index';

const ENDPOINT_RESPONSES: Record<string, unknown> = {
    '/eth/stats': { symbol: 'eth', apy: 3.08, nextRewardPayout: 0 },
    '/eth/validators-queue': { activationTime: 86_400 },
    '/sol/stats': { symbol: 'sol', apy: 6.24 },
    '/trx/stats': [
        { address: 'TAddress', name: 'LugaNodes', url: 'https://luganodes.com', apr: 4 },
    ],
    '/ada/pools?limit=1000': { pools: [{ id: 'pool1', apy: 2.5, saturation: 40 }] },
};

const ETH_STATS_OPTIONS = { routeParams: { networkSymbol: 'eth' } } as const;

const createApis = (
    queryClient: QueryClient = createQueryClient({ shouldRefetchOnEvents: false }),
) => ({
    ethereum: createEthereumStakingApi({ queryClient }),
    solana: createSolanaStakingApi({ queryClient }),
    cardano: createCardanoStakingApi({ queryClient }),
    tron: createTronStakingApi({ queryClient }),
});

describe('staking API queries', () => {
    let fetchSpy: jest.SpiedFunction<typeof fetch>;

    const getPath = (input: RequestInfo | URL) =>
        new Request(input).url.replace(defaultEarnStakingWorkerBaseUrl, '');

    const getRequestedPaths = () => fetchSpy.mock.calls.map(([input]) => getPath(input)).toSorted();

    beforeEach(() => {
        earnStakingWorkerBaseUrl.set(defaultEarnStakingWorkerBaseUrl);
        fetchSpy = jest
            .spyOn(globalThis, 'fetch')
            .mockImplementation(input =>
                Promise.resolve(Response.json(ENDPOINT_RESPONSES[getPath(input)] ?? {})),
            );
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('sends one request for concurrent calls of the same endpoint', async () => {
        const { ethereum } = createApis();

        const results = await Promise.all([
            ethereum.getStakingStats(ETH_STATS_OPTIONS),
            ethereum.getStakingStats(ETH_STATS_OPTIONS),
        ]);

        expect(results).toEqual([
            ENDPOINT_RESPONSES['/eth/stats'],
            ENDPOINT_RESPONSES['/eth/stats'],
        ]);
        expect(getRequestedPaths()).toEqual(['/eth/stats']);
    });

    it('sends a request for each endpoint of every network', async () => {
        const { ethereum, solana, cardano, tron } = createApis();

        await Promise.all([
            ethereum.getStakingStats(ETH_STATS_OPTIONS),
            ethereum.getEthereumValidatorsQueue(),
            solana.getStakingStats({ routeParams: { networkSymbol: 'sol' } }),
            cardano.getCardanoPools({ params: { limit: 1000 } }),
            tron.getTronStakingStats(),
        ]);

        expect(getRequestedPaths()).toEqual([
            '/ada/pools?limit=1000',
            '/eth/stats',
            '/eth/validators-queue',
            '/sol/stats',
            '/trx/stats',
        ]);
    });

    it('joins a running fetch of the Tron stats under the useTronStakingStats key', async () => {
        const queryClient = createQueryClient({ shouldRefetchOnEvents: false });
        const { tron } = createApis(queryClient);

        const results = await Promise.all([
            queryClient.fetchQuery({
                queryKey: earnStakingApiQueryKeys.tronStakingStats.queryKey,
                queryFn: () => getTronStakingStats(),
            }),
            tron.getTronStakingStats(),
        ]);

        expect(results).toEqual([
            ENDPOINT_RESPONSES['/trx/stats'],
            ENDPOINT_RESPONSES['/trx/stats'],
        ]);
        expect(getRequestedPaths()).toEqual(['/trx/stats']);
    });

    it.each<{
        endpoint: string;
        queryKey: QueryKey;
        query: (apis: ReturnType<typeof createApis>) => Promise<unknown>;
    }>([
        {
            endpoint: '/eth/stats',
            queryKey: earnStakingApiQueryKeys.stakingStats('eth').queryKey,
            query: ({ ethereum }) => ethereum.getStakingStats(ETH_STATS_OPTIONS),
        },
        {
            endpoint: '/eth/validators-queue',
            queryKey: earnStakingApiQueryKeys.stakingValidatorsQueue(undefined).queryKey,
            query: ({ ethereum }) => ethereum.getEthereumValidatorsQueue(),
        },
        {
            endpoint: '/sol/stats',
            queryKey: earnStakingApiQueryKeys.stakingStats('sol').queryKey,
            query: ({ solana }) =>
                solana.getStakingStats({ routeParams: { networkSymbol: 'sol' } }),
        },
        {
            endpoint: '/ada/pools?limit=1000',
            queryKey: earnStakingApiQueryKeys.stakingCardanoPools(1000, undefined).queryKey,
            query: ({ cardano }) => cardano.getCardanoPools({ params: { limit: 1000 } }),
        },
        {
            endpoint: '/trx/stats',
            queryKey: earnStakingApiQueryKeys.tronStakingStats.queryKey,
            query: ({ tron }) => tron.getTronStakingStats(),
        },
    ])(
        'keeps the $endpoint request when a hook observing its key leaves mid-fetch',
        async ({ endpoint, queryKey, query }) => {
            const response = createDeferred<Response>();
            fetchSpy.mockImplementation(() => response.promise);
            const queryClient = createQueryClient({ shouldRefetchOnEvents: false });

            const result = query(createApis(queryClient));
            const unsubscribe = new QueryObserver(queryClient, { queryKey }).subscribe(() => {});
            unsubscribe();
            response.resolve(Response.json(ENDPOINT_RESPONSES[endpoint]));

            await expect(result).resolves.toEqual(ENDPOINT_RESPONSES[endpoint]);
        },
    );

    it('gives the refresh the new Tron stats, not the cached ones, when a hook leaves mid-fetch', async () => {
        const response = createDeferred<Response>();
        fetchSpy.mockImplementation(() => response.promise);
        const queryClient = createQueryClient({ shouldRefetchOnEvents: false });
        queryClient.setQueryData(earnStakingApiQueryKeys.tronStakingStats.queryKey, [
            { address: 'TAddress', name: 'LugaNodes', url: 'https://luganodes.com', apr: 3 },
        ]);

        const refresh = createApis(queryClient).tron.getTronStakingStats();
        const unsubscribe = new QueryObserver(queryClient, {
            queryKey: earnStakingApiQueryKeys.tronStakingStats.queryKey,
            staleTime: 5 * 60 * 1000,
        }).subscribe(() => {});
        unsubscribe();
        response.resolve(Response.json(ENDPOINT_RESPONSES['/trx/stats']));

        await expect(refresh).resolves.toEqual(ENDPOINT_RESPONSES['/trx/stats']);
    });

    it('fetches the endpoint again once the shared request has settled', async () => {
        const { ethereum } = createApis();

        await ethereum.getStakingStats(ETH_STATS_OPTIONS);
        await ethereum.getStakingStats(ETH_STATS_OPTIONS);

        expect(getRequestedPaths()).toEqual(['/eth/stats', '/eth/stats']);
    });

    it('leaves the retries to the caller', async () => {
        fetchSpy.mockImplementation(() =>
            Promise.resolve(new Response('Bad gateway', { status: 502 })),
        );
        const retryingQueryClient = new QueryClient({
            defaultOptions: { queries: { retry: 3, retryDelay: 0 } },
        });
        const { ethereum } = createApis(retryingQueryClient);

        await expect(ethereum.getStakingStats(ETH_STATS_OPTIONS)).rejects.toThrow();

        expect(getRequestedPaths()).toEqual(['/eth/stats']);
    });

    it('stops only the aborted caller, leaving the shared request to the others', async () => {
        const { ethereum } = createApis();
        const abortController = new AbortController();

        const abortedStats = ethereum.getStakingStats({
            ...ETH_STATS_OPTIONS,
            signal: abortController.signal,
        });
        const stats = ethereum.getStakingStats(ETH_STATS_OPTIONS);
        abortController.abort(new Error('Left the page'));

        await expect(abortedStats).rejects.toThrow('Left the page');
        await expect(stats).resolves.toEqual(ENDPOINT_RESPONSES['/eth/stats']);
        expect(getRequestedPaths()).toEqual(['/eth/stats']);
    });

    it('keeps no response once the shared request has settled', async () => {
        const queryClient = createQueryClient({ shouldRefetchOnEvents: false });
        const { ethereum, solana, cardano, tron } = createApis(queryClient);

        await Promise.all([
            ethereum.getStakingStats(ETH_STATS_OPTIONS),
            ethereum.getEthereumValidatorsQueue(),
            solana.getStakingStats({ routeParams: { networkSymbol: 'sol' } }),
            cardano.getCardanoPools({ params: { limit: 1000 } }),
            tron.getTronStakingStats(),
        ]);
        // TanStack removes a settled query with no `gcTime` in a timeout of its own.
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(queryClient.getQueryCache().getAll()).toEqual([]);
    });
});
