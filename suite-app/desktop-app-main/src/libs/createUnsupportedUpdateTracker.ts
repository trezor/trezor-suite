import type { UpdateInfo, VerifyUpdateSupport } from 'electron-updater';

type UnsupportedUpdateTracker = {
    isUpdateSupported: VerifyUpdateSupport;
    getUnsupportedUpdate: () => UpdateInfo | undefined;
    reset: () => void;
};

/**
 * Wraps electron-updater's `isUpdateSupported` check (the OS version against `minimumSystemVersion`
 * of the update manifest) to remember the update it rejected. electron-updater reports such an
 * update only as "not available", the same as when the app is up to date.
 *
 * See setUpdateManifestMinimumSystemVersion.mjs for the CI script that sets the minimal supported versions in the manifests.
 */
export const createUnsupportedUpdateTracker = (
    isUpdateSupported: VerifyUpdateSupport,
): UnsupportedUpdateTracker => {
    let unsupportedUpdate: UpdateInfo | undefined;

    return {
        isUpdateSupported: async updateInfo => {
            const isSupported = await isUpdateSupported(updateInfo);
            unsupportedUpdate = isSupported ? undefined : updateInfo;

            return isSupported;
        },
        getUnsupportedUpdate: () => unsupportedUpdate,
        reset: () => {
            unsupportedUpdate = undefined;
        },
    };
};
