import { type DesktopApi } from '@suite/desktop-app-api';

import { type BioAuthSettingsStorage, type BioAuthVerifier } from './bioAuth';

export type DesktopApiBioAuthVerifierDeps = {
    desktopApi: Pick<DesktopApi, 'isBioAuthAvailable' | 'validateBioAuth'>;
};

/** Only the main process can show the Touch ID or Windows Hello prompt. */
export const createDesktopApiBioAuthVerifier = (
    deps: DesktopApiBioAuthVerifierDeps,
): BioAuthVerifier => ({
    isAvailable: () => deps.desktopApi.isBioAuthAvailable(),
    verify: params => deps.desktopApi.validateBioAuth(params),
});

export type DesktopApiBioAuthSettingsStorageDeps = {
    desktopApi: Pick<DesktopApi, 'getBioAuthSettings' | 'setBioAuthSettings'>;
};

/** The settings stay in the main process store, where they survive a cleared renderer storage. */
export const createDesktopApiBioAuthSettingsStorage = (
    deps: DesktopApiBioAuthSettingsStorageDeps,
): BioAuthSettingsStorage => ({
    load: () => deps.desktopApi.getBioAuthSettings(),
    save: settings => deps.desktopApi.setBioAuthSettings(settings),
});
