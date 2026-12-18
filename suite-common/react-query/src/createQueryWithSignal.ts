import type {
    DefaultError,
    QueryClient,
    QueryExecuteOptions,
    QueryKey,
} from '@tanstack/react-query';

import { promiseRaceWithSignal } from '@trezor/utils';

export type QueryWithSignalOptions<
    TQueryFnData,
    TData = TQueryFnData,
    TQueryKey extends QueryKey = QueryKey,
> = QueryExecuteOptions<TQueryFnData, DefaultError, TData, TQueryFnData, TQueryKey> & {
    signal?: AbortSignal;
};

/**
 * Runs `queryClient.query` for a caller with its own abort signal.
 * The query client takes no signal from its caller: the query function gets one of the query's own,
 * which TanStack aborts only when the query itself is cancelled.
 * So a caller's signal stops only that caller's wait, never the fetch that concurrent callers of the key share.
 * Once started, the fetch runs to completion even when every caller has aborted;
 * a caller whose signal has already aborted starts none.
 * A caller that joins a running fetch also runs on the options of the caller that started it.
 */
export const createQueryWithSignal = <
    TQueryFnData,
    TData = TQueryFnData,
    TQueryKey extends QueryKey = QueryKey,
>(
    queryClient: QueryClient,
    { signal, ...queryOptions }: QueryWithSignalOptions<TQueryFnData, TData, TQueryKey>,
): Promise<TData> => {
    if (signal?.aborted) {
        return Promise.reject(signal.reason);
    }

    return promiseRaceWithSignal(
        queryClient.query<TQueryFnData, DefaultError, TData, TQueryFnData, TQueryKey>(queryOptions),
        signal,
    );
};
