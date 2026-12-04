import { randomBytes } from 'crypto';
import { powerSaveBlocker as electronPowerSaveBlocker, net, session } from 'electron';
import { promises as fs } from 'fs';
import { release } from 'os';
import path from 'path';

import type { WebauthnTransport } from '@suite/desktop-app-api';
import {
    EncryptionUnavailable,
    type WebauthnAuthenticator,
} from '@suite-common/platform-encryption';
import { isMacOs, isWindows } from '@trezor/env-utils';
import { err } from '@trezor/type-utils';

import { webauthnRelyingPartyId } from './config';
import { type DesktopMainApp, createDesktopMainApp } from './createDesktopMainApp';
import { ipcMain } from './ipcMain';
import { createPowerSaveBlocker } from './libs/createPowerSaveBlocker';
import { type ILogger, Logger } from './libs/logger';
import { MainWindowProxy } from './libs/main-window-proxy';
import { createNativeWebauthnAuthenticator } from './libs/native-webauthn-authenticator';
import {
    type SystemBioAuth,
    createMacSystemBioAuth,
    createUnsupportedSystemBioAuth,
    createWindowsSystemBioAuth,
} from './libs/system-bio-auth';

type DesktopMainCompositionRoot = { app: DesktopMainApp };

const createPlatformSystemBioAuth = (logger: ILogger): SystemBioAuth => {
    if (isMacOs()) return createMacSystemBioAuth();
    if (isWindows()) {
        return createWindowsSystemBioAuth({ logger, resourcesPath: global.resourcesPath });
    }

    return createUnsupportedSystemBioAuth();
};

type PlatformWebauthn = {
    nativeWebauthnAuthenticator: WebauthnAuthenticator;
    getWebauthnTransport: () => Promise<WebauthnTransport>;
};

const unsupportedNativeWebauthnAuthenticator: WebauthnAuthenticator = {
    isAvailable: () => Promise.resolve(false),
    createCredential: () =>
        Promise.resolve(err(EncryptionUnavailable('The system passkey API is macOS only'))),
    evaluatePrf: () =>
        Promise.resolve(err(EncryptionUnavailable('The system passkey API is macOS only'))),
};

// Chromium's macOS passkeys ignore PRF, so macOS uses the system passkey API, and elsewhere the
// renderer runs WebAuthn in its frame, as on web.
const createPlatformWebauthn = (mainWindowProxy: MainWindowProxy): PlatformWebauthn => {
    if (!isMacOs()) {
        return {
            nativeWebauthnAuthenticator: unsupportedNativeWebauthnAuthenticator,
            getWebauthnTransport: () => Promise.resolve('frame'),
        };
    }

    const nativeWebauthnAuthenticator = createNativeWebauthnAuthenticator({
        relyingPartyId: webauthnRelyingPartyId,
        // The passkey API evaluates PRF from macOS 15, which runs Darwin 24.
        isPlatformSupported: () => Number(release().split('.')[0]) >= 24,
        getNativeWindowHandle: () => mainWindowProxy.getInstance()?.getNativeWindowHandle(),
        createCredential: async (publicKeyOptions, additionalOptions) =>
            (await import('electron-webauthn')).createCredential(
                publicKeyOptions,
                additionalOptions,
            ),
        getCredential: async (publicKeyOptions, additionalOptions) =>
            (await import('electron-webauthn')).getCredential(publicKeyOptions, additionalOptions),
        getRandomBytes: length => new Uint8Array(randomBytes(length)),
    });

    return {
        nativeWebauthnAuthenticator,
        getWebauthnTransport: async () =>
            (await nativeWebauthnAuthenticator.isAvailable()) ? 'native' : 'unavailable',
    };
};

export const createDesktopMainCompositionRoot = (): DesktopMainCompositionRoot => {
    const logger = new Logger();

    const mainWindowProxy = new MainWindowProxy();
    const powerSaveBlocker = createPowerSaveBlocker({ electronPowerSaveBlocker, logger });

    return {
        app: createDesktopMainApp({
            logger,
            mainWindowProxy,
            powerSaveBlocker,
            randomBytes,
            systemBioAuth: createPlatformSystemBioAuth(logger),
            ipcMain,
            // The session exists only once the app is ready, so it is read when the handler is set.
            handleHttpRequests: handler => session.defaultSession.protocol.handle('http', handler),
            passThroughHttpRequest: request =>
                net.fetch(request, { bypassCustomProtocolHandlers: true }),
            readWebauthnFrameScript: () =>
                fs.readFile(path.join(__dirname, 'webauthn-frame.js'), 'utf8'),
            ...createPlatformWebauthn(mainWindowProxy),
        }),
    };
};
