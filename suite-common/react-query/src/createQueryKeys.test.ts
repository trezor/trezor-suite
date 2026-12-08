import {
    QueryClient,
    type QueryFunction,
    type SkipToken,
    queryOptions,
    skipToken,
} from '@tanstack/react-query';

import { createQueryKeys } from './createQueryKeys';

type Branded = string & { __brand: 'Branded' };
const branded = 'id' as Branded;

type Equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const expectType = <T extends true>(_: T) => _;

const keys = createQueryKeys('feature', {
    all: null,
    summary: {
        queryFn: () => Promise.resolve({ count: 1 }),
        staleTime: 500,
    },
    detail: (id: Branded, page: number | undefined) => [id, page],
    history: (id: Branded) => ({
        queryKey: [id],
        contextQueries: {
            chart: (range: '1d' | '1w') => [range],
            price: (currency: 'usd' | 'eur') => ({
                queryKey: [currency],
                queryFn: () => Promise.resolve(1),
            }),
        },
    }),
    total: (id: Branded) => ({
        queryKey: [id],
        queryFn: () => Promise.resolve(`total of ${id}`),
        staleTime: 1000,
    }),
    injected: (id: Branded, deps?: { fetchName: (id: Branded) => Promise<string> }) => ({
        queryKey: [id],
        queryFn: deps ? () => deps.fetchName(id) : skipToken,
    }),
});

describe('createQueryKeys', () => {
    it('prefixes every key with the scope and the key name', () => {
        expect(keys._def).toEqual(['feature']);
        expect(keys.all).toEqual({ _def: ['feature', 'all'], queryKey: ['feature', 'all'] });
        expect(keys.detail._def).toEqual(['feature', 'detail']);
        expect(keys.detail(branded, 2)).toEqual({ queryKey: ['feature', 'detail', 'id', 2] });
    });

    it('nests child keys under the key of their parent', () => {
        const history = keys.history(branded);

        expect(history.queryKey).toEqual(['feature', 'history', 'id']);
        expect(history._ctx.chart._def).toEqual(['feature', 'history', 'id', 'chart']);
        expect(history._ctx.chart('1w').queryKey).toEqual([
            'feature',
            'history',
            'id',
            'chart',
            '1w',
        ]);
    });

    it('fetches with the query function of a key and caches under its key', async () => {
        const queryClient = new QueryClient();
        const total = keys.total(branded);

        expect(total.queryKey).toEqual(['feature', 'total', 'id']);
        expect(total.staleTime).toBe(1000);
        await expect(queryClient.fetchQuery(total)).resolves.toBe('total of id');
        expect(queryClient.getQueryData(total.queryKey)).toBe('total of id');

        expect(keys.summary._def).toEqual(['feature', 'summary']);
        expect(keys.summary.staleTime).toBe(500);
        await expect(queryClient.fetchQuery(keys.summary)).resolves.toEqual({ count: 1 });
        expect(queryClient.getQueryData(keys.summary.queryKey)).toEqual({ count: 1 });

        const price = keys.history(branded)._ctx.price('usd');
        expect(price.queryKey).toEqual(['feature', 'history', 'id', 'price', 'usd']);
        await expect(queryClient.fetchQuery(price)).resolves.toBe(1);
    });

    it('leaves dependencies of the fetch out of the key and skips the fetch without them', async () => {
        const queryClient = new QueryClient();
        const deps = { fetchName: (id: Branded) => Promise.resolve(`name of ${id}`) };

        expect(keys.injected(branded).queryKey).toEqual(['feature', 'injected', 'id']);
        expect(keys.injected(branded).queryFn).toBe(skipToken);
        await expect(queryClient.fetchQuery(keys.injected(branded, deps))).resolves.toBe(
            'name of id',
        );

        const cached = queryClient.getQueryData(keys.injected(branded).queryKey);
        expectType<Equal<typeof cached, string | undefined>>(true);
        expect(cached).toBe('name of id');
        expectType<
            Equal<
                ReturnType<typeof keys.injected>['queryFn'],
                QueryFunction<string, readonly ['feature', 'injected', Branded]> | SkipToken
            >
        >(true);
    });

    it('types each key as the exact tuple of its parts', () => {
        expectType<Equal<typeof keys._def, readonly ['feature']>>(true);
        expectType<
            Equal<
                ReturnType<typeof keys.detail>['queryKey'],
                readonly ['feature', 'detail', Branded, number | undefined]
            >
        >(true);
        expectType<
            Equal<
                ReturnType<ReturnType<typeof keys.history>['_ctx']['chart']>['queryKey'],
                readonly ['feature', 'history', Branded, 'chart', '1d' | '1w']
            >
        >(true);

        expectType<
            Equal<
                ReturnType<typeof keys.total>['queryFn'],
                QueryFunction<string, readonly ['feature', 'total', Branded]>
            >
        >(true);
        expectType<
            Equal<
                ReturnType<ReturnType<typeof keys.history>['_ctx']['price']>['queryFn'],
                QueryFunction<
                    number,
                    readonly ['feature', 'history', Branded, 'price', 'usd' | 'eur']
                >
            >
        >(true);
        expectType<Equal<ReturnType<typeof keys.total>['staleTime'], number>>(true);
        const cachedSummary = new QueryClient().getQueryData(keys.summary.queryKey);
        expectType<Equal<typeof cachedSummary, { count: number } | undefined>>(true);
        expect(cachedSummary).toBeUndefined();

        const totalOptions = queryOptions({ ...keys.total(branded) });
        expect(totalOptions.queryKey).toEqual(['feature', 'total', 'id']);
        expectType<
            Equal<
                typeof totalOptions extends { queryFn?: QueryFunction<infer Data, any> }
                    ? Data
                    : never,
                string
            >
        >(true);

        const cached = new QueryClient().getQueryData(keys.total(branded).queryKey);
        expectType<Equal<typeof cached, string | undefined>>(true);
        expect(cached).toBeUndefined();

        // @ts-expect-error a plain string is not the branded parameter
        keys.detail('id', 1);
    });

    it('keeps the scope as the prefix of the registry', () => {
        // @ts-expect-error a key may not take the name of the registry's prefix
        const registry = createQueryKeys('other', { _def: null });

        expect(registry._def).toEqual(['other']);
    });
});
