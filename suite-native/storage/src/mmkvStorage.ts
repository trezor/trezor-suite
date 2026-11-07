import { Alert, AppState } from 'react-native';
import { type MMKV, createMMKV, deleteMMKV, existsMMKV } from 'react-native-mmkv';
import RNRestart from 'react-native-restart';

import { captureException, captureMessage, flush } from '@sentry/react-native';
import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import { type Storage } from 'redux-persist';

import { unecryptedJotaiStorage } from './atomWithUnecryptedStorage';
import { ENCRYPTION_KEY, type EnsureEncryptionKeyDep } from './createEnsureEncryptionKey';
import { ENCRYPTED_STORAGE_ID } from './encryptedStorageId';
import { getStorageKeyFailureTags } from './getStorageKeyFailureTags';
import { waitForActiveAppState } from './waitForActiveAppState';

export const clearStorage = ({ mmkvInstance }: { mmkvInstance: MMKV | null }) => {
    captureMessage('User triggered Clear App Storage action.', 'error');
    unecryptedJotaiStorage.clearAll();
    mmkvInstance?.clearAll();
    RNRestart.restart();
};

const SENTRY_FLUSH_TIMEOUT_MS = 2000;

// The restart reloads the JS runtime and drops events that Sentry has not passed to the native SDK
// yet. Sentry's flush has no time limit of its own, so cap the wait to always reach the restart.
const flushSentryEvents = async () => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    try {
        await Promise.race([
            flush(),
            new Promise<void>(resolve => {
                timeoutId = setTimeout(resolve, SENTRY_FLUSH_TIMEOUT_MS);
            }),
        ]);
    } catch {
        // Restart even if flushing Sentry fails.
    } finally {
        clearTimeout(timeoutId);
    }
};

// Deletes the encrypted storage together with its key, so the next start begins with a new key.
// Clearing the storage would not help when its key is missing or cannot open it.
const resetEncryptedStorage = async () => {
    captureMessage('User triggered Clear App Storage action.', 'error');

    try {
        try {
            deleteMMKV(ENCRYPTED_STORAGE_ID);

            // MMKV ignores errors when deleting the files, so report when the storage still exists.
            if (existsMMKV(ENCRYPTED_STORAGE_ID)) {
                captureException(new Error('Encrypted storage still exists after deletion'), {
                    tags: getStorageKeyFailureTags('delete-failed'),
                });
            }
        } catch (error) {
            captureException(error, { tags: getStorageKeyFailureTags('delete-failed') });
        }

        await SecureStore.deleteItemAsync(ENCRYPTION_KEY).catch(error => {
            captureException(error, { tags: getStorageKeyFailureTags('delete-failed') });
        });

        try {
            unecryptedJotaiStorage.clearAll();
        } catch (error) {
            captureException(error);
        }
    } finally {
        await flushSentryEvents();
        // Restart even when deletion fails, so the user is not left without any screen.
        RNRestart.restart();
    }
};

type ConfirmStorageResetParams = {
    onCancel: () => void;
};

const confirmStorageReset = ({ onCancel }: ConfirmStorageResetParams) => {
    Alert.alert(
        'Clear app storage?',
        'This deletes the app data stored on this phone, including your wallets and settings. Funds on your Trezor device are not affected. You will need to add your wallets again.',
        [
            {
                text: 'Cancel',
                onPress: onCancel,
                style: 'cancel',
            },
            {
                text: 'Clear app storage',
                onPress: () => {
                    void resetEncryptedStorage();
                },
                style: 'destructive',
            },
        ],
        { cancelable: false },
    );
};

const alertUser = () => {
    // If storage can't load, app is never set as ready so we need to hide splash screen here to make the alert visible.
    SplashScreen.hideAsync();
    Alert.alert(
        'Unable to load app data',
        'Try restarting the app. If the issue persists, you may need to clear the app’s storage. This won’t affect assets on your Trezor device.',
        [
            {
                text: 'Clear app storage',
                onPress: () => confirmStorageReset({ onCancel: alertUser }),
                style: 'destructive',
            },
            {
                text: 'Restart app',
                onPress: () => {
                    RNRestart.restart();
                },
                isPreferred: true,
                style: 'default',
            },
        ],
        // Dismissing the alert would leave the user without any screen.
        { cancelable: false },
    );
};

type MMKVStorageDeps = EnsureEncryptionKeyDep;

type GetMMKVRaw = {
    getMMKV: () => Promise<MMKV>;
};

export type MMKVStorage = Storage & GetMMKVRaw;

export type MMKVStorageDep = { mmkvStorage: MMKVStorage };

export type GetMMKVStorageDep = {
    getMMKVStorage: () => Promise<MMKV>;
};

export const injectGetMMKVStorage = (services: GetMMKVStorageDep): GetMMKVStorageDep => ({
    getMMKVStorage: services.getMMKVStorage,
});

export const createMMKVStorage = (deps: MMKVStorageDeps): MMKVStorage => {
    let mmkvPromise: Promise<MMKV> | null = null;

    const openMMKV = async () => {
        const encryptionKey = await deps.ensureEncryptionKey();

        if (encryptionKey === null) {
            throw new Error('Encryption key is unreadable!');
        }

        return createMMKV({
            id: ENCRYPTED_STORAGE_ID,
            encryptionKey,
        });
    };

    const initMMKV = async (): Promise<MMKV> => {
        const hasStartedActive = AppState.currentState === 'active';

        try {
            return await openMMKV();
        } catch (error) {
            // In background, the key can be unreadable only until the device is unlocked, and the
            // user would not see the alert. Retry once the app becomes active instead, also when
            // an attempt started in background fails only after the app became active.
            if (!hasStartedActive || AppState.currentState !== 'active') {
                await waitForActiveAppState();

                return initMMKV();
            }

            alertUser();
            // Rethrow the error so it can be caught by Sentry.
            throw error;
        }
    };

    const ensureMMKV = () => {
        // Concurrent callers share one initialization, which may wait until the app becomes active.
        mmkvPromise ??= initMMKV().catch(error => {
            mmkvPromise = null;
            throw error;
        });

        return mmkvPromise;
    };

    return {
        getMMKV: () => ensureMMKV(),
        setItem: async (key, value) => {
            (await ensureMMKV()).set(key, value);

            return true;
        },
        getItem: async key => (await ensureMMKV()).getString(key),
        removeItem: async key => {
            (await ensureMMKV()).remove(key);
        },
    };
};
