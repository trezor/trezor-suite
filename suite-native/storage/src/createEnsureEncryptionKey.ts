export const ENCRYPTION_KEY = 'STORAGE_ENCRYPTION_KEY';
import { type AppStateStatus } from 'react-native';

import { captureException } from '@sentry/react-native';
import { getRandomBytes } from 'expo-crypto';

import { type Branded } from '@trezor/type-utils';

export type StorageEncryptionKey = string & Branded<'StorageEncryptionKey'>;

export type EnsureEncryptionKey = () => Promise<StorageEncryptionKey | null>;

export type AppStateDep = {
    appState: {
        currentState?: string | null;
        addEventListener: (
            type: 'change',
            listener: (appState: AppStateStatus) => void,
        ) => { remove: () => void };
    };
};

export type SecureStoreDep = {
    secureStore: {
        getItemAsync: (key: string) => Promise<string | null>;
        setItemAsync: (key: string, value: string) => Promise<void>;
    };
};

type EnsureEncryptionKeyDeps = AppStateDep & SecureStoreDep;

export type EnsureEncryptionKeyDep = {
    ensureEncryptionKey: EnsureEncryptionKey;
};

const resolveEncryptionKey = (
    deps: EnsureEncryptionKeyDeps,
): Promise<StorageEncryptionKey | null> => {
    // iOS keeps the keychain locked while the phone is locked, so a failed read is expected
    // whenever the app runs outside the foreground.
    const captureReadError = (...args: Parameters<typeof captureException>) => {
        if (deps.appState.currentState === 'active') {
            captureException(...args);
        }
    };

    return deps.secureStore
        .getItemAsync(ENCRYPTION_KEY)
        .catch(error => {
            // If there is an error, report it and try to read one more time.
            captureReadError(error, { tags: { attempt: 1 } });

            // There were some trouble reading from the SecureStore,
            // let's wait a bit to make sure it wasn't just temporary error.
            return new Promise(resolve => setTimeout(resolve, 100))
                .then(() => deps.secureStore.getItemAsync(ENCRYPTION_KEY))
                .catch(errorOnGet => {
                    captureReadError(errorOnGet, { tags: { attempt: 2 } });

                    // It's not possible to read from SecureStore,
                    // and we don't want to set a new key or reset storage without user interaction.
                    // It might happen on the background when the phone is locked.
                    // Undefined distinguishes a failed read from SecureStore's null (key not found).
                    return undefined;
                });
        })
        .then(secureKey => {
            if (secureKey === undefined) return null;
            if (secureKey != null) return secureKey as StorageEncryptionKey;

            // If we are here, it means that we have no encryption key in storage.
            // We need to generate a new one. This should happen only once on first app start.
            const newSecureKey = Buffer.from(getRandomBytes(16)).toString(
                'hex',
            ) as StorageEncryptionKey;

            return deps.secureStore
                .setItemAsync(ENCRYPTION_KEY, newSecureKey)
                .then(() => newSecureKey)
                .catch(err => {
                    captureException(err);

                    return null;
                });
        });
};

export const createEnsureEncryptionKey = (deps: EnsureEncryptionKeyDeps): EnsureEncryptionKey => {
    let secureKeyPromise: Promise<StorageEncryptionKey | null> | null = null;

    return () => {
        secureKeyPromise ??= resolveEncryptionKey(deps).then(secureKey => {
            // An unreadable key must not stick: the next call can succeed once the phone is unlocked.
            if (secureKey === null) secureKeyPromise = null;

            return secureKey;
        });

        return secureKeyPromise;
    };
};
