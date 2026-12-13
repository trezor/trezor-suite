import { type ReactNode, Suspense, useState } from 'react';

import { RetryableLazyContext } from './RetryableLazyContext';
import { type RetryableLazyLoader } from './createRetryableLazy';

export type RetryableLazyProps<TProps extends object> = {
    loader: RetryableLazyLoader<TProps>;
    componentProps: TProps;
    loadingFallback?: ReactNode;
    errorFallback?: ReactNode;
};

/**
 * Renders a component created with `createRetryableLazy` behind `Suspense`.
 * Pins the lazy wrapper for the lifetime of this mount so re-renders never re-fetch after a
 * failed load, and provides the failure fallback and post-commit re-arm hook via context.
 * `loader` is read on the first render only, so pass one created at module level.
 */
export const RetryableLazy = <TProps extends object>({
    loader,
    componentProps,
    loadingFallback = null,
    errorFallback = null,
}: RetryableLazyProps<TProps>) => {
    const [MountedComponent] = useState(() => loader.getComponent());

    const onLoadFailure = () => {
        loader.rearm(MountedComponent);
    };

    return (
        <RetryableLazyContext.Provider value={{ onLoadFailure, errorFallback }}>
            <Suspense fallback={loadingFallback}>
                <MountedComponent {...componentProps} />
            </Suspense>
        </RetryableLazyContext.Provider>
    );
};
