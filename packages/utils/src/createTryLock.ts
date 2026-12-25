/**
 * Non-blocking implementation of a lock (try-lock). If two tasks attempt to run
 * concurrently under the same `lockId`, only the first one runs; subsequent callers
 * are skipped immediately and resolve to `null`.
 *
 * In contrast with `getMutex` / `getSynchronize`, where concurrent tasks wait in a FIFO
 * queue until the lock is released, `createTryLock` drops overlapping calls while busy.
 *
 * Optionally takes a `lockId` param, in which case only tasks with the same lock id
 * block each other.
 */
export const createTryLock = () => {
    const DEFAULT_ID = Symbol();
    const activeLocks = new Set<PropertyKey>();

    return async <T>(
        task: () => Promise<T> | T,
        lockId: PropertyKey = DEFAULT_ID,
    ): Promise<T | null> => {
        if (activeLocks.has(lockId)) {
            return null;
        }

        activeLocks.add(lockId);

        try {
            return await task();
        } finally {
            activeLocks.delete(lockId);
        }
    };
};

export type TryLock = ReturnType<typeof createTryLock>;
