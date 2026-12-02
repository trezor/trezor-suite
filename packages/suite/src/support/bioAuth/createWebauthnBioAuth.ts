import { type EncryptionError } from '@suite-common/platform-encryption';
import { type Result } from '@trezor/type-utils';

import { type BioAuth, type BioAuthListener, type BioAuthSettings } from './bioAuth';

const SETTINGS_STORAGE_KEY = 'trezor-suite-bio-auth-enabled';

export type WebauthnBioAuthDeps = {
    storage: Pick<Storage, 'getItem' | 'setItem'>;
    isAvailable: () => Promise<boolean>;
    /** Asks the passkey of the platform encryption, unless its key is loaded already. */
    unlock: () => Promise<Result<void, EncryptionError>>;
    /** Drops the loaded key, so that the next unlock asks the passkey. */
    lock: () => void;
};

export type WebauthnBioAuth = BioAuth & {
    /** The passkey encrypts only once the user turned the app lock on. */
    isEnabled: () => boolean;
};

/**
 * Unlocks the app with the passkey of the platform encryption, so a single prompt both unlocks the
 * app and loads the key of the encrypted data.
 */
export const createWebauthnBioAuth = (deps: WebauthnBioAuthDeps): WebauthnBioAuth => {
    const listeners: BioAuthListener[] = [];
    let isValidated = false;
    let hasValidated = false;

    const isEnabled = () => deps.storage.getItem(SETTINGS_STORAGE_KEY) === 'true';

    return {
        isEnabled,
        getSettings: () => Promise.resolve({ enabled: isEnabled() }),
        setSettings: (settings: BioAuthSettings) => {
            deps.storage.setItem(SETTINGS_STORAGE_KEY, String(settings.enabled));
            listeners.forEach(listener => listener.onSettingsChanged(settings));

            return Promise.resolve();
        },
        isAvailable: deps.isAvailable,
        isValidated: () => Promise.resolve(isValidated),
        validate: async () => {
            // The first unlock may use the key that decrypting the storage at startup asked the passkey
            // for a moment ago. Any later one, e.g. after locking the app, asks the passkey again.
            if (hasValidated) {
                deps.lock();
            }

            const result = await deps.unlock();
            if (!result.success) {
                return { success: false, message: result.error.message };
            }

            hasValidated = true;
            isValidated = true;
            listeners.forEach(listener => listener.onValidationChanged(true));

            return { success: true };
        },
        subscribe: listener => {
            listeners.push(listener);
        },
    };
};
