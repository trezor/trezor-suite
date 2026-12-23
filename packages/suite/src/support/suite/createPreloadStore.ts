import {
    type StorageErrorPayload,
    setStorageCorrupted,
    setStorageError,
} from '@suite/suite-lifecycle';

import { storageLoad } from '#src/actions/suite/storageLifecycleActions';
import { type DbDep } from '#src/storage/Db';
import { type EarlyStorageReadDep } from '#src/storage/readStorageEarly';
import { readStoredState } from '#src/storage/readStoredState';
import { toStoragePayload } from '#src/storage/toStoragePayload';

type PreloadStoreDeps = DbDep & Partial<EarlyStorageReadDep>;

export type PreloadStoreAction =
    | ReturnType<typeof storageLoad | typeof setStorageError | typeof setStorageCorrupted>
    | undefined;

export type PreloadStore = () => Promise<PreloadStoreAction>;

export type PreloadStoreDep = { preloadStore: PreloadStore };

// Load persisted state before rendering the Redux-connected app. The store is created
// synchronously during composition and hydrated with this result during initialization.
export const createPreloadStore = (deps: PreloadStoreDeps): PreloadStore => {
    const { db } = deps;
    // The function below lives as long as the app. It must not capture `deps`, and it drops the
    // early read once used, or the whole stored state would stay in memory.
    let { earlyStorageRead } = deps;

    return async () => {
        if (!db.isSupported()) return;

        try {
            const earlyRead = await earlyStorageRead;
            earlyStorageRead = undefined;

            // A different version means that the database gets upgraded below, which the connection of
            // the early read would block. It stays open for as long as the transactions are being read.
            const currentRead = earlyRead?.version === db.version ? earlyRead : undefined;
            if (!currentRead) await earlyRead?.closed;

            // The runtime handlers dispatch setStorageError into Redux, but during startup the store is
            // not hydrated yet and the outcome must become the preload action itself, so that
            // hydration returns setStorageError instead of storageLoad. Route the same IndexedDB events
            // into this promise while the database opens, then hand the dispatching handlers back.
            const { onBlocked, onBlocking } = db;
            const dbError = await new Promise<StorageErrorPayload | undefined>(
                (resolve, reject) => {
                    db.onBlocked = () => resolve('blocked');
                    db.onBlocking = () => resolve('blocking');
                    // Opening can fail without a blocked event (e.g. an Electron profile lock).
                    // Let the storage-error handling below settle startup instead of leaving the loader hanging.
                    db.getDB().then(() => resolve(undefined), reject);
                },
            ).finally(() => {
                // Restore the runtime lifecycle handlers after checking for startup errors.
                db.onBlocked = onBlocked;
                db.onBlocking = onBlocking;
            });

            if (dbError) {
                return setStorageError(dbError);
            }

            const stored = currentRead?.stored ?? (await readStoredState(db));

            return storageLoad(toStoragePayload(stored));
        } catch (error) {
            console.error(error); // Report the error to sentry instead of silently failing

            return setStorageCorrupted(error.message);
        }
    };
};
