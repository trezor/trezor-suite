import {
    type BioAuth,
    type BioAuthListener,
    type BioAuthSettingsStorage,
    type BioAuthVerifier,
} from './bioAuth';

const BLUR_LOCK_AFTER_MS = 5 * 60 * 1000;
const MASTER_LOCK_AFTER_MS = 24 * 60 * 60 * 1000;
const AVAILABILITY_CHECK_AFTER_MS = 10_000;

export type BioAuthDeps = {
    verifier: BioAuthVerifier;
    settingsStorage: BioAuthSettingsStorage;
    window: Pick<
        Window,
        | 'addEventListener'
        | 'removeEventListener'
        | 'requestAnimationFrame'
        | 'cancelAnimationFrame'
    >;
    now: () => number;
};

/**
 * The app lock shared by desktop and web, which differ only in how the user is verified.
 *
 * Timers are not reliable for minutes or hours, as a suspended computer or a background tab delays
 * them, so every frame compares timestamps instead. Frames stop while the window is hidden, which is
 * why focusing the window checks again before anything shows.
 */
export const createBioAuth = (deps: BioAuthDeps): BioAuth => {
    const listeners = new Set<BioAuthListener>();
    let isEnabled = false;
    let isAvailable: boolean | undefined;
    let validatedAt: number | undefined;
    let blurredAt: number | undefined;
    let availabilityCheckedAt = Number.NEGATIVE_INFINITY;
    let frameId: number | undefined;

    const notify = (notifyListener: (listener: BioAuthListener) => void) =>
        listeners.forEach(notifyListener);

    const hasElapsed = (since: number | undefined, durationMs: number) =>
        since !== undefined && deps.now() - since >= durationMs;

    const isValidated = () =>
        validatedAt !== undefined && !hasElapsed(validatedAt, MASTER_LOCK_AFTER_MS);

    const lock = () => {
        validatedAt = undefined;
        notify(listener => listener.onValidationChanged(false));
    };

    const lockIfExpired = () => {
        if (validatedAt === undefined) return;

        const isBlurredTooLong = isEnabled && hasElapsed(blurredAt, BLUR_LOCK_AFTER_MS);
        if (!isValidated() || isBlurredTooLong) {
            lock();
        }
    };

    const checkAvailability = async () => {
        availabilityCheckedAt = deps.now();
        const nextIsAvailable = await deps.verifier.isAvailable().catch(() => false);
        if (nextIsAvailable === isAvailable) return;
        isAvailable = nextIsAvailable;
        notify(listener => listener.onAvailabilityChanged(nextIsAvailable));
    };

    const onFrame = () => {
        lockIfExpired();
        // Biometrics can be turned off in the system settings while the app runs.
        if (hasElapsed(availabilityCheckedAt, AVAILABILITY_CHECK_AFTER_MS)) {
            checkAvailability();
        }
        frameId = deps.window.requestAnimationFrame(onFrame);
    };

    const onBlur = () => {
        blurredAt = deps.now();
    };

    const onFocus = () => {
        lockIfExpired();
        blurredAt = undefined;
    };

    const start = async () => {
        // The desktop store leaves the setting undefined until the user first changes it.
        isEnabled = (await deps.settingsStorage.load()).enabled === true;
        deps.window.addEventListener('blur', onBlur);
        deps.window.addEventListener('focus', onFocus);
        frameId = deps.window.requestAnimationFrame(onFrame);
    };

    const dispose = () => {
        if (frameId !== undefined) {
            deps.window.cancelAnimationFrame(frameId);
        }
        deps.window.removeEventListener('blur', onBlur);
        deps.window.removeEventListener('focus', onFocus);
        listeners.clear();
    };

    const setEnabled = async (enabled: boolean) => {
        await deps.settingsStorage.save({ enabled });
        isEnabled = enabled;
        notify(listener => listener.onSettingsChanged({ enabled }));
    };

    const validate = async (params: { message: string }) => {
        const result = await deps.verifier.verify(params);
        if (!result.success) {
            return result;
        }

        validatedAt = deps.now();
        blurredAt = undefined;
        notify(listener => listener.onValidationChanged(true));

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
