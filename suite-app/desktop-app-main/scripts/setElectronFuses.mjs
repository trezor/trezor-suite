import {
    FuseState,
    FuseV1Options,
    FuseVersion,
    flipFuses,
    getCurrentFuseWire,
} from '@electron/fuses';
import path from 'node:path';
/**
 * @typedef {import('app-builder-lib').Hooks} Hooks
 * @typedef {'darwin' | 'win32' | 'linux'} SupportedPlatformName
 */

/** @type {readonly SupportedPlatformName[]} */
const supportedPlatformNames = ['darwin', 'win32', 'linux'];

/**
 * @param {string} platformName
 * @returns {platformName is SupportedPlatformName}
 */
const isSupportedPlatformName = platformName =>
    supportedPlatformNames.includes(/** @type {SupportedPlatformName} */ (platformName));

// copied from https://github.com/electron-userland/electron-builder/blob/04be5699c664e6a93e093b820a16ad516355b5c7/packages/app-builder-lib/src/platformPackager.ts#L430-L434
/* @type {{ darwin: string, win32: string, linux: string }} */
const binaryExtensionByPlatformNameMap = {
    darwin: '.app',
    win32: '.exe',
    linux: '',
};

const commonFuses = {
    // Electron leaves the cookie store on disk in plain text by default. With the fuse, cookie values
    // are encrypted with the key Chromium keeps in the OS store (the Keychain on macOS, DPAPI on
    // Windows, the keyring or a plain-text-equivalent fallback on Linux) — the same key the app's
    // `safeStorage` already uses. The in-app browser keeps a third party's signed-in session on disk
    // for a persistent catalog entry, which is what makes this worth having. One-way: cookies written
    // before the switch are encrypted on their next write, and turning the fuse off again would leave
    // the store unreadable.
    [FuseV1Options.EnableCookieEncryption]: true,
    [FuseV1Options.RunAsNode]: false,
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.LoadBrowserProcessSpecificV8Snapshot]: false, // default value
};

const fusesToFlipByPlatformNameMap = {
    darwin: {
        ...commonFuses,
        [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
        [FuseV1Options.OnlyLoadAppFromAsar]: true,
    },
    win32: {
        ...commonFuses,
        [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
        [FuseV1Options.OnlyLoadAppFromAsar]: true,
    },
    // As of Electron 39, ASAR integrity is not supported on Linux
    linux: {
        ...commonFuses,
    },
};

/**
 * Reads the fuses back from the binary, so that a build whose fuses are not set as configured fails
 * instead of shipping.
 * @param {string} binaryPath
 * @param {Partial<Record<FuseV1Options, boolean>>} expectedFuses
 */
const verifyElectronFuses = async (binaryPath, expectedFuses) => {
    const fuseWire = await getCurrentFuseWire(binaryPath);
    const mismatchedFuseNames = Object.entries(expectedFuses)
        .filter(([fuse, isEnabled]) => {
            const expectedState = isEnabled ? FuseState.ENABLE : FuseState.DISABLE;
            const fuseNumber = /** @type {FuseV1Options} */ (Number(fuse));

            return fuseWire[fuseNumber] !== expectedState;
        })
        .map(([fuse]) => FuseV1Options[Number(fuse)]);

    if (mismatchedFuseNames.length > 0) {
        throw new Error(
            `Electron fuses in ${binaryPath} are not set as configured: ${mismatchedFuseNames.join(', ')}`,
        );
    }
};

/** @type {Hooks['afterPack']} **/
const afterPackHookSetElectronFuses = async context => {
    const { electronPlatformName, appOutDir } = context;

    if (!isSupportedPlatformName(electronPlatformName)) {
        console.warn('Skipping electron fuses (unknown platform).');

        return;
    }
    const fusesToFlip = fusesToFlipByPlatformNameMap[electronPlatformName];
    const ext = binaryExtensionByPlatformNameMap[electronPlatformName];
    const appName = context.packager.appInfo.productFilename;
    const binaryFilename = `${appName}${ext}`;
    const binaryPath = path.join(appOutDir, binaryFilename);

    console.info(`Setting electron fuses on ${binaryPath}`);

    await flipFuses(binaryPath, {
        version: FuseVersion.V1,
        ...fusesToFlip,
    });

    await verifyElectronFuses(binaryPath, fusesToFlip);

    console.info('Successfully set electron fuses');
};

// eslint-disable-next-line import/no-default-export
export default afterPackHookSetElectronFuses;
