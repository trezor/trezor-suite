import { useSyncExternalStore } from 'react';

import { type Observable } from './createObservableState';

/**
 * Reads a slice of a service's observable state; the component re-renders only when the slice changes
 * (compared with `Object.is`).
 *
 * The selector must return a part of the snapshot, never a freshly built object, otherwise every
 * render sees a new value.
 *
 * ```ts
 * const torBootstrap = useObservable(torBootstrapProgress.state, snapshot => snapshot);
 * ```
 */
export const useObservable = <T, TSelected>(
    observable: Observable<T>,
    selector: (snapshot: T) => TSelected,
): TSelected =>
    useSyncExternalStore(observable.subscribe, () => selector(observable.getSnapshot()));
