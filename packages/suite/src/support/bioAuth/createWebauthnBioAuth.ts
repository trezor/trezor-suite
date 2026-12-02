import { type EncryptionError } from '@suite-common/platform-encryption';
import { type Result } from '@trezor/type-utils';

import { type BioAuthSettingsStorage, type BioAuthVerifier } from './bioAuth';

const SETTINGS_STORAGE_KEY = 'trezor-suite-bio-auth-enabled';

export type WebauthnBioAuthVerifierDeps = {
    isAvailable: () => Promise<boolean>;
    /** Asks the passkey of the platform encryption, unless its key is loaded already. */
    unlock: () => Promise<Result<void, EncryptionError>>;
    /** Drops the loaded key, so that the next unlock asks the passkey. */
    lock: () => void;
};

/**
 * Verifies with the passkey of the platform encryption, so a single prompt both unlocks the app and
 * loads the key of the encrypted data.
 */
export const createWebauthnBioAuthVerifier = (
    deps: WebauthnBioAuthVerifierDeps,
): BioAuthVerifier => {
    let hasVerified = false;

    return {
        isAvailable: deps.isAvailable,
        verify: async () => {
            // The first unlock may use the key that decrypting the storage at startup asked the passkey
            // for a moment ago. Any later one, e.g. after locking the app, asks the passkey again.
            if (hasVerified) {
                deps.lock();
            }

            const result = await deps.unlock();
            if (!result.success) {
                return { success: false, message: result.error.message };
            }

            hasVerified = true;

            return { success: true };
        },
    };
};

export type LocalBioAuthSettingsStorageDeps = {
    storage: Pick<Storage, 'getItem' | 'setItem'>;
};

export const createLocalBioAuthSettingsStorage = (
    deps: LocalBioAuthSettingsStorageDeps,
): BioAuthSettingsStorage => ({
    load: () => Promise.resolve({ enabled: deps.storage.getItem(SETTINGS_STORAGE_KEY) === 'true' }),
    save: settings => {
        deps.storage.setItem(SETTINGS_STORAGE_KEY, String(settings.enabled));

        return Promise.resolve();
    },
});
