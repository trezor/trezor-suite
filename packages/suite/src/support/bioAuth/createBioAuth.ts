import {
    type BioAuth,
    type BioAuthListener,
    type BioAuthSettingsStorage,
    type BioAuthVerifier,
} from './bioAuth';

const BLUR_LOCK_TIMEOUT_MS = 5 * 60 * 1000;
const MASTER_LOCK_TIMEOUT_MS = 24 * 60 * 60 * 1000;
const AVAILABILITY_POLL_INTERVAL_MS = 10_000;

export type BioAuthDeps = {
    verifier: BioAuthVerifier;
    settingsStorage: BioAuthSettingsStorage;
    window: Pick<Window, 'addEventListener' | 'removeEventListener'>;
    now: () => number;
};

/** The app lock shared by desktop and web, which differ only in how the user is verified. */
export const createBioAuth = (deps: BioAuthDeps): BioAuth => {
    const listeners = new Set<BioAuthListener>();
    let isEnabled = false;
    let isAvailable: boolean | undefined;
    let validatedAt: number | undefined;
    let blurTimeout: ReturnType<typeof setTimeout> | undefined;
    let masterTimeout: ReturnType<typeof setTimeout> | undefined;
    let availabilityInterval: ReturnType<typeof setInterval> | undefined;

    const isValidated = () =>
        validatedAt !== undefined && deps.now() < validatedAt + MASTER_LOCK_TIMEOUT_MS;

    const clearLockTimeouts = () => {
        clearTimeout(blurTimeout);
        clearTimeout(masterTimeout);
    };

    const lock = () => {
        clearLockTimeouts();
        validatedAt = undefined;
        listeners.forEach(listener => listener.onValidationChanged(false));
    };

    const onBlur = () => {
        if (!isEnabled) return;
        clearTimeout(blurTimeout);
        blurTimeout = setTimeout(lock, BLUR_LOCK_TIMEOUT_MS);
    };

    const onFocus = () => clearTimeout(blurTimeout);

    const checkAvailability = async () => {
        const nextIsAvailable = await deps.verifier.isAvailable().catch(() => false);
        if (nextIsAvailable === isAvailable) return;
        isAvailable = nextIsAvailable;
        listeners.forEach(listener => listener.onAvailabilityChanged(nextIsAvailable));
    };

    const start = async () => {
        // The desktop store leaves the setting undefined until the user first changes it.
        isEnabled = (await deps.settingsStorage.load()).enabled === true;
        deps.window.addEventListener('blur', onBlur);
        deps.window.addEventListener('focus', onFocus);
        // Biometrics can be turned off in the system settings while the app runs.
        availabilityInterval = setInterval(checkAvailability, AVAILABILITY_POLL_INTERVAL_MS);
    };

    const dispose = () => {
        clearLockTimeouts();
        clearInterval(availabilityInterval);
        deps.window.removeEventListener('blur', onBlur);
        deps.window.removeEventListener('focus', onFocus);
        listeners.clear();
    };

    const setEnabled = async (enabled: boolean) => {
        await deps.settingsStorage.save({ enabled });
        isEnabled = enabled;
        if (!enabled) {
            clearLockTimeouts();
        }
        listeners.forEach(listener => listener.onSettingsChanged({ enabled }));
    };

    const validate = async (params: { message: string }) => {
        const result = await deps.verifier.verify(params);
        if (!result.success) {
            return result;
        }

        validatedAt = deps.now();
        clearTimeout(masterTimeout);
        masterTimeout = setTimeout(lock, MASTER_LOCK_TIMEOUT_MS);
        listeners.forEach(listener => listener.onValidationChanged(true));

        return result;
    };

    const subscribe = (listener: BioAuthListener) => {
        listeners.add(listener);

        return () => {
            listeners.delete(listener);
        };
    };

    return {
        start,
        dispose,
        isEnabled: () => isEnabled,
        setEnabled,
        isAvailable: () => deps.verifier.isAvailable(),
        isValidated,
        validate,
        lock,
        subscribe,
    };
};
