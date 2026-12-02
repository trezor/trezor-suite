export type BioAuthSettings = { enabled: boolean };

export type BioAuthValidationResult = { success: true } | { success: false; message: string };

export type BioAuthListener = {
    onSettingsChanged: (settings: BioAuthSettings) => void;
    onAvailabilityChanged: (isAvailable: boolean) => void;
    onValidationChanged: (isValidated: boolean) => void;
};

/**
 * Locks the app behind the platform's biometrics: Touch ID or Windows Hello, or a passkey on web.
 * @serviceContract
 */
export type BioAuth = {
    getSettings: () => Promise<BioAuthSettings>;
    setSettings: (settings: BioAuthSettings) => Promise<void>;
    isAvailable: () => Promise<boolean>;
    isValidated: () => Promise<boolean>;
    validate: (params: { message: string }) => Promise<BioAuthValidationResult>;
    subscribe: (listener: BioAuthListener) => void;
};

export type BioAuthDep = { bioAuth: BioAuth };

export const injectBioAuth = (services: any): BioAuthDep => ({ bioAuth: services.bioAuth });
