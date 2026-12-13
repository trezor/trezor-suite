import { useContext, useEffect } from 'react';

import { RetryableLazyContext } from './RetryableLazyContext';

/**
 * Stand-in component resolved by `createRetryableLazy` when a chunk fails to load.
 * Re-arms the loader in an effect (after commit, not inside `import().catch()`) so the failed mount
 * keeps its fallback across re-renders while the next mount retries.
 */
export const LazyLoadFailed = () => {
    const context = useContext(RetryableLazyContext);
    const onLoadFailure = context?.onLoadFailure;

    useEffect(() => {
        onLoadFailure?.();
    }, [onLoadFailure]);

    return context?.errorFallback ?? null;
};
