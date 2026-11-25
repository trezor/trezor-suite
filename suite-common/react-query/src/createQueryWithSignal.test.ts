import { QueryClient, queryOptions } from '@tanstack/react-query';

import { createDeferred } from '@trezor/utils';

import { createQueryWithSignal } from './createQueryWithSignal';

const createFetch = () => {
    const response = createDeferred<string>();
    const queryFn = jest.fn((_context: { signal: AbortSignal }) => response.promise);

    return { queryFn, response };
};

describe('createQueryWithSignal', () => {
    it('shares one fetch among concurrent callers of a key', async () => {
        const queryClient = new QueryClient();
        const { queryFn, response } = createFetch();

        const results = Promise.all([
            createQueryWithSignal(queryClient, { queryKey: ['stats'], queryFn }),
            createQueryWithSignal(queryClient, { queryKey: ['stats'], queryFn }),
        ]);
        response.resolve('stats');

        await expect(results).resolves.toEqual(['stats', 'stats']);
        expect(queryFn).toHaveBeenCalledTimes(1);
    });

    it('stops only the aborted caller, leaving the shared fetch to the others', async () => {
        const queryClient = new QueryClient();
        const { queryFn, response } = createFetch();
        const abortController = new AbortController();

        const abortedResult = createQueryWithSignal(queryClient, {
            queryKey: ['stats'],
            queryFn,
            signal: abortController.signal,
        });
        const result = createQueryWithSignal(queryClient, { queryKey: ['stats'], queryFn });
        abortController.abort(new Error('Left the page'));
        response.resolve('stats');

        await expect(abortedResult).rejects.toThrow('Left the page');
        await expect(result).resolves.toBe('stats');
        expect(queryFn.mock.calls[0]?.[0].signal.aborted).toBe(false);
    });

    it('runs the shared fetch to completion when every caller has aborted', async () => {
        const queryClient = new QueryClient();
        const { queryFn, response } = createFetch();
        const statsQuery = queryOptions({ queryKey: ['stats'], queryFn });
        const abortControllers = [new AbortController(), new AbortController()];

        const results = abortControllers.map(({ signal }) =>
            createQueryWithSignal(queryClient, { ...statsQuery, signal }),
        );
        abortControllers.forEach(abortController =>
            abortController.abort(new Error('Left the page')),
        );

        await expect(Promise.all(results)).rejects.toThrow('Left the page');
        response.resolve('stats');
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(queryFn).toHaveBeenCalledTimes(1);
        expect(queryFn.mock.calls[0]?.[0].signal.aborted).toBe(false);
        expect(queryClient.getQueryData(statsQuery.queryKey)).toBe('stats');
    });

    it('starts no fetch for a caller whose signal has already aborted', async () => {
        const queryClient = new QueryClient();
        const { queryFn } = createFetch();

        await expect(
            createQueryWithSignal(queryClient, {
                queryKey: ['stats'],
                queryFn,
                signal: AbortSignal.abort(new Error('Left the page')),
            }),
        ).rejects.toThrow('Left the page');
        expect(queryFn).not.toHaveBeenCalled();
    });
});
