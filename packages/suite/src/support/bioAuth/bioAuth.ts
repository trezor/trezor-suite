export type BioAuthSettings = { enabled: boolean };

export type BioAuthValidationResult = { success: true } | { success: false; message: string };

export type BioAuthListener = {
    onSettingsChanged: (settings: BioAuthSettings) => void;
    onAvailabilityChanged: (isAvailable: boolean) => void;
    onValidationChanged: (isValidated: boolean) => void;
};

/**
 * Asks the user to prove it is them: Touch ID or Windows Hello on desktop, a passkey on web.
 * @serviceContract
 */
export type BioAuthVerifier = {
    isAvailable: () => Promise<boolean>;
    verify: (params: { message: string }) => Promise<BioAuthValidationResult>;
};

/** @serviceContract */
export type BioAuthSettingsStorage = {
    load: () => Promise<BioAuthSettings>;
    save: (settings: BioAuthSettings) => Promise<void>;
};

/**
 * Locks the app behind the platform's biometrics, and locks it again after a while.
 * @serviceContract
 */
export type BioAuth = {
    /** Loads the settings, so the app knows whether to unlock before it reads the storage. */
    start: () => Promise<void>;
    dispose: () => void;
    isEnabled: () => boolean;
    setEnabled: (enabled: boolean) => Promise<void>;
    isAvailable: () => Promise<boolean>;
    isValidated: () => boolean;
    validate: (params: { message: string }) => Promise<BioAuthValidationResult>;
    lock: () => void;
    /** Returns the unsubscribe. */
    subscribe: (listener: BioAuthListener) => () => void;
};

export type BioAuthDep = { bioAuth: BioAuth };

export const injectBioAuth = (services: any): BioAuthDep => ({ bioAuth: services.bioAuth });
