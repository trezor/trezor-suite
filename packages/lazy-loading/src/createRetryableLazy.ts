import { type ComponentProps, type ComponentType, type LazyExoticComponent, lazy } from 'react';

import { LazyLoadFailed } from './LazyLoadFailed';

export type RetryableLazyLoader<TProps extends object> = {
    getComponent: () => LazyExoticComponent<ComponentType<TProps>>;
    rearm: (failed: LazyExoticComponent<ComponentType<TProps>>) => void;
};

/**
 * Creates a `React.lazy` loader that degrades in place on chunk load failure instead of crashing,
 * and re-arms itself once the failed mount commits so a subsequent mount retries the download.
 *
 * Pair with `<RetryableLazy>`. Keep the `import()` call literal at the call site so webpack
 * preserves `webpackExports` / `webpackChunkName` and Vite can analyze it statically.
 */
export const createRetryableLazy = <TComponent extends ComponentType<any>>(
    load: () => Promise<{ default: TComponent }>,
): RetryableLazyLoader<ComponentProps<TComponent>> => {
    const loadWithFallback = (): Promise<{ default: ComponentType<ComponentProps<TComponent>> }> =>
        load().catch(() => ({ default: LazyLoadFailed }));

    let current = lazy(loadWithFallback);

    return {
        getComponent: () => current,
        rearm: failed => {
            if (current === failed) {
                current = lazy(loadWithFallback);
            }
        },
    };
};
