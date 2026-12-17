import { type MMKV, type deleteMMKV } from 'react-native-mmkv';

import { ENCRYPTED_STORAGE_ID } from './mmkvStorage';

export type ClearStorageDeps = {
    deleteMMKV: typeof deleteMMKV;
    unencryptedStorage: Pick<MMKV, 'clearAll'>;
    reportClearStorage: () => void;
};

export type ClearStorageParams = {
    mmkvInstance: MMKV | null;
};

export type ClearStorage = (params: ClearStorageParams) => void;

export type ClearStorageDep = { clearStorage: ClearStorage };

/**
 * Wipes all persisted app data. Pass `null` when the encrypted storage never opened.
 */
export const createClearStorage =
    (deps: ClearStorageDeps): ClearStorage =>
    params => {
        deps.reportClearStorage();
        deps.unencryptedStorage.clearAll();

        if (params.mmkvInstance === null) {
            // Storage that failed to open has no instance to clear, so its files are deleted instead.
            // MMKV destroys an open instance it deletes, which is why an open one is only cleared.
            deps.deleteMMKV(ENCRYPTED_STORAGE_ID);
        } else {
            params.mmkvInstance.clearAll();
        }
    };

export const injectClearStorage = (services: ClearStorageDep): ClearStorageDep => ({
    clearStorage: services.clearStorage,
});
