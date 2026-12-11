import { type ReactNode } from 'react';

import { type GuardedQuery, getQueriesState } from './getQueriesState';

export type QueryBoundaryProps = {
    queries: readonly GuardedQuery[];
    pendingFallback: ReactNode;
    renderError: (retry: () => void) => ReactNode;
    children: ReactNode;
};

export const QueryBoundary = ({
    queries,
    pendingFallback,
    renderError,
    children,
}: QueryBoundaryProps) => {
    const { status, retry } = getQueriesState(queries);

    if (status === 'pending') {
        return pendingFallback;
    }

    if (status === 'error') {
        return renderError(retry);
    }

    return children;
};
