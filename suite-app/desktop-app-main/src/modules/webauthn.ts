import type { WebauthnTransport } from '@suite/desktop-app-api';
import { type WebauthnAuthenticator } from '@suite-common/platform-encryption';

import type { StrictIpcMain } from '../ipcMain';
import type { Dependencies } from './module';
import {
    type WebauthnFrameProtocolHandler,
    createActivateWebauthnFrame,
    createWebauthnFrameProtocolHandler,
    createWebauthnFrameRequestGuard,
} from '../libs/webauthn-frame';
import { createEvaluatePrfFromIpc } from '../libs/webauthn-ipc';

export type WebauthnModuleDeps = Pick<Dependencies, 'mainWindowProxy' | 'interceptor'> & {
    ipcMain: Pick<StrictIpcMain, 'handle'>;
    /** Answers every http request of the app's session with the handler. */
    handleHttpRequests: (handler: WebauthnFrameProtocolHandler) => void;
    /** Sends an http request to the network, past the handler above. */
    passThroughHttpRequest: (request: Request) => Promise<Response>;
    readWebauthnFrameScript: () => Promise<string>;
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
    deps.handleHttpRequests(
        createWebauthnFrameProtocolHandler({
            readFrameScript: deps.readWebauthnFrameScript,
            passThrough: deps.passThroughHttpRequest,
        }),
    );

    const activateWebauthnFrame = createActivateWebauthnFrame({
        getChildFrames: () =>
            deps.mainWindowProxy.getInstance()?.webContents.mainFrame.frames ?? [],
    });
    const evaluatePrfFromIpc = createEvaluatePrfFromIpc({
        webauthnAuthenticator: deps.nativeWebauthnAuthenticator,
    });

    deps.ipcMain.handle('webauthn/activate-frame', () => activateWebauthnFrame());
    deps.ipcMain.handle('webauthn/get-transport', () => deps.getWebauthnTransport());
    deps.ipcMain.handle('webauthn/create-credential', () =>
        deps.nativeWebauthnAuthenticator.createCredential(),
    );
    deps.ipcMain.handle('webauthn/evaluate-prf', (_, params) => evaluatePrfFromIpc(params));
};
