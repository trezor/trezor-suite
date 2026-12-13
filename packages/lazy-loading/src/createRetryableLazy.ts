import { type ComponentProps, type ComponentType, type LazyExoticComponent, lazy } from 'react';

import { LazyLoadFailed } from './LazyLoadFailed';

export type RetryableLazyLoader<TProps extends object> = {
    /** @internal For `<RetryableLazy>` only: after a failure, the component renders that boundary's fallback. */
    getComponent: () => LazyExoticComponent<ComponentType<TProps>>;
    /** @internal For `<RetryableLazy>` only: swaps `failed` for a fresh wrapper once its mount commits. */
    rearm: (failed: LazyExoticComponent<ComponentType<TProps>>) => void;
};

/**
 * Creates a `React.lazy` loader that degrades in place on chunk load failure instead of crashing,
 * and re-arms itself once the failed mount commits so a subsequent mount retries the download.
 *
 * Call it at module level and render it only through `<RetryableLazy>`. Keep the `import()` call
 * literal at the call site so webpack preserves `webpackExports` / `webpackChunkName` and Vite can
 * analyze it statically.
 */
export const createRetryableLazy = <TComponent extends ComponentType<any>>(
    load: () => Promise<{ default: TComponent }>,
): RetryableLazyLoader<ComponentProps<TComponent>> => {
    const loadWithFallback = (): Promise<{ default: ComponentType<ComponentProps<TComponent>> }> =>
        load().catch((error: unknown) => {
            // As in `loadModule`: a failed download is an expected network condition, so warn, as errors go to Sentry.
            console.warn('Lazy loading failed:', error);

            return { default: LazyLoadFailed };
        });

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
