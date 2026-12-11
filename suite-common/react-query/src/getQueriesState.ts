import { type QueryStatus, type UseQueryResult } from '@tanstack/react-query';

export type GuardedQuery = Pick<
    UseQueryResult<unknown, unknown>,
    'data' | 'isError' | 'isFetching' | 'refetch'
>;

export type QueriesState = {
    status: QueryStatus;
    retry: () => void;
};

const hasNoData = (query: GuardedQuery) => query.data === undefined;

const getQueriesStatus = (queriesWithoutData: GuardedQuery[]): QueryStatus => {
    // Data from an earlier fetch outlives a failed refetch, so only a query without data blocks.
    if (queriesWithoutData.length === 0) {
        return 'success';
    }

    // A first load or a retry, which v5 runs with the error status still set.
    if (queriesWithoutData.some(query => query.isFetching)) {
        return 'pending';
    }

    if (queriesWithoutData.some(query => query.isError)) {
        return 'error';
    }

    return 'pending';
};

/**
 * The status of the queries together, and a retry that refetches those without data.
 * Unlike the status of one query, it is an error only when a query that failed has no data.
 */
export const getQueriesState = (queries: readonly GuardedQuery[]): QueriesState => {
    const queriesWithoutData = queries.filter(hasNoData);

    return {
        status: getQueriesStatus(queriesWithoutData),
        retry: () => {
            queriesWithoutData.forEach(query => {
                query.refetch();
            });
        },
    };
};
