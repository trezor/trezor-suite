import { net, session } from 'electron';
import { promises as fs } from 'fs';
import path from 'path';

import type { WebauthnTransport } from '@suite/desktop-app-api';
import { type WebauthnAuthenticator } from '@suite-common/platform-encryption';

import { ipcMain } from '../ipcMain';
import { type Dependencies } from './module';
import {
    createActivateWebauthnFrame,
    createWebauthnFrameProtocolHandler,
    createWebauthnFrameRequestGuard,
} from '../libs/webauthn-frame';
import { createEvaluatePrfFromIpc } from '../libs/webauthn-ipc';

export type WebauthnModuleDeps = Pick<Dependencies, 'mainWindowProxy' | 'interceptor'> & {
    /** The operating system's passkey API, used where Chromium's passkeys ignore PRF. */
    nativeWebauthnAuthenticator: WebauthnAuthenticator;
    getWebauthnTransport: () => Promise<WebauthnTransport>;
};

/** Registered before the window loads, as the renderer embeds the WebAuthn frame right away. */
export const initWebauthnModule = (deps: WebauthnModuleDeps) => {
    deps.interceptor.onBeforeRequest(
        createWebauthnFrameRequestGuard({
            getMainWindowTopFrame: () => deps.mainWindowProxy.getInstance()?.webContents.mainFrame,
        }),
    );

    // Answering the frame origin here keeps it off the network: no port is opened, so no other
    // process can serve or read it. Electron can only take over the whole http scheme, so every
    // other http request is passed on unchanged.
    session.defaultSession.protocol.handle(
        'http',
        createWebauthnFrameProtocolHandler({
            readFrameScript: () => fs.readFile(path.join(__dirname, 'webauthn-frame.js'), 'utf8'),
            passThrough: request => net.fetch(request, { bypassCustomProtocolHandlers: true }),
        }),
    );

    const activateWebauthnFrame = createActivateWebauthnFrame({
        getChildFrames: () =>
            deps.mainWindowProxy.getInstance()?.webContents.mainFrame.frames ?? [],
    });
    const evaluatePrfFromIpc = createEvaluatePrfFromIpc({
        webauthnAuthenticator: deps.nativeWebauthnAuthenticator,
    });

    ipcMain.handle('webauthn/activate-frame', () => activateWebauthnFrame());
    ipcMain.handle('webauthn/get-transport', () => deps.getWebauthnTransport());
    ipcMain.handle('webauthn/create-credential', () =>
        deps.nativeWebauthnAuthenticator.createCredential(),
    );
    ipcMain.handle('webauthn/evaluate-prf', (_, params) => evaluatePrfFromIpc(params));
};
