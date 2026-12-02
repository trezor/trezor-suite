import { type DesktopApi } from '@suite/desktop-app-api';

import { type BioAuth } from './bioAuth';

export type DesktopApiBioAuthDeps = {
    desktopApi: Pick<
        DesktopApi,
        | 'getBioAuthSettings'
        | 'setBioAuthSettings'
        | 'isBioAuthAvailable'
        | 'getBioAuthStatus'
        | 'validateBioAuth'
        | 'on'
    >;
};

/** The main process validates with Touch ID or Windows Hello and keeps the settings. */
export const createDesktopApiBioAuth = (deps: DesktopApiBioAuthDeps): BioAuth => ({
    getSettings: () => deps.desktopApi.getBioAuthSettings(),
    setSettings: settings => deps.desktopApi.setBioAuthSettings(settings),
    isAvailable: () => deps.desktopApi.isBioAuthAvailable(),
    isValidated: () => deps.desktopApi.getBioAuthStatus(),
    validate: params => deps.desktopApi.validateBioAuth(params),
    subscribe: listener => {
        deps.desktopApi.on('bio-auth/settings-changed', listener.onSettingsChanged);
        deps.desktopApi.on(
            'bio-auth/bio-auth-availability-changed',
            listener.onAvailabilityChanged,
        );
        deps.desktopApi.on('bio-auth/validation-status-changed', listener.onValidationChanged);
    },
});
