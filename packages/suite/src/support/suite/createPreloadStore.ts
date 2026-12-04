import {
    type StorageErrorPayload,
    setStorageCorrupted,
    setStorageError,
    setStorageLocked,
} from '@suite/suite-lifecycle';

import { storageLoad } from '#src/actions/suite/storageLifecycleActions';
import { type DbDep } from '#src/storage/Db';
import { loadStoragePayload } from '#src/storage/loadStoragePayload';
import { type WalletRecordStorageDep, mergeWalletRecords } from '#src/storage/walletRecordStorage';

type PreloadStoreDeps = DbDep & WalletRecordStorageDep;

export type PreloadStoreAction =
    | ReturnType<
          | typeof storageLoad
          | typeof setStorageError
          | typeof setStorageCorrupted
          | typeof setStorageLocked
      >
    | undefined;

export type PreloadStore = () => Promise<PreloadStoreAction>;

export type PreloadStoreDep = { preloadStore: PreloadStore };

// Load persisted state before rendering the Redux-connected app. The store is created
// synchronously during composition and hydrated with this result during initialization.
export const createPreloadStore =
    (deps: PreloadStoreDeps): PreloadStore =>
    async () => {
        if (!deps.db.isSupported()) return;

        try {
            // The runtime handlers dispatch setStorageError into Redux, but during startup the store is
            // not hydrated yet and the outcome must become the preload action itself, so that
            // hydration returns setStorageError instead of storageLoad. Route the same IndexedDB events
            // into this promise while the database opens, then hand the dispatching handlers back.
            const { onBlocked, onBlocking } = deps.db;
            const dbError = await new Promise<StorageErrorPayload | undefined>(
                (resolve, reject) => {
                    deps.db.onBlocked = () => resolve('blocked');
                    deps.db.onBlocking = () => resolve('blocking');
                    // Opening can fail without a blocked event (e.g. an Electron profile lock).
                    // Let the storage-error handling below settle startup instead of leaving the loader hanging.
                    deps.db.getDB().then(() => resolve(undefined), reject);
                },
            ).finally(() => {
                // Restore the runtime lifecycle handlers after checking for startup errors.
                deps.db.onBlocked = onBlocked;
                deps.db.onBlocking = onBlocking;
            });

            if (dbError) {
                return setStorageError(dbError);
            }

            const payload = await loadStoragePayload(deps.db);
            const encryptedWalletRecords = await deps.walletRecordStorage.loadEncrypted();
            if (!encryptedWalletRecords.success) {
                console.error(
                    `Storage: decrypting the remembered wallets failed: ${encryptedWalletRecords.error.type}`,
                );

                return setStorageLocked();
            }

            // A failed move must not fail the startup: the records are loaded either way.
            await deps.walletRecordStorage
                .encryptPlaintext()
                .catch(error =>
                    console.error('Storage: encrypting the plaintext wallets failed', error),
                );

            return storageLoad({
                ...payload,
                ...mergeWalletRecords(payload, encryptedWalletRecords.payload),
            });
        } catch (error) {
            console.error(error); // Report the error to sentry instead of silently failing

            return setStorageCorrupted(error.message);
        }
    };
