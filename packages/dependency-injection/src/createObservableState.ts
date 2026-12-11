/**
 * State owned by a stateful service, readable and observable by anyone, changeable only by its owner.
 * Its shape maps one to one onto `useSyncExternalStore`.
 */
export type Observable<T> = {
    getSnapshot: () => T;
    subscribe: (listener: () => void) => () => void;
};

export type ObservableState<T> = {
    state: Observable<T>;
    update: (next: T) => void;
};

/**
 * The owning service keeps `update` private and exposes only `state`, so it stays the single writer.
 * Snapshots are immutable: every change replaces the snapshot instead of mutating it.
 */
export const createObservableState = <T>(initial: T): ObservableState<T> => {
    let snapshot = initial;
    const listeners = new Set<() => void>();

    return {
        state: {
            getSnapshot: () => snapshot,
            subscribe: listener => {
                listeners.add(listener);

                return () => {
                    listeners.delete(listener);
                };
            },
        },
        update: next => {
            if (Object.is(next, snapshot)) {
                return;
            }

            snapshot = next;
            listeners.forEach(listener => listener());
        },
    };
};
