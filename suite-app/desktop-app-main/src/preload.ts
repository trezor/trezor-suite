import { contextBridge, ipcRenderer } from 'electron';

import { createDesktopApiBridge } from '@suite/desktop-app-api-electron';
import { isCodesignBuild } from '@trezor/env-utils';
import { exposeIpcProxy } from '@trezor/ipc-proxy';

import '@sentry/electron/preload'; // With this only IPCMode.Classic is ever taken into account
import { hasSwitch } from './libs/process-switches';

const cspNonce = process.argv
    .find(p => p.startsWith('--csp-nonce'))
    ?.replace('--csp-nonce=', '')
    ?.trim();

contextBridge.exposeInMainWorld('cspNonce', cspNonce);

contextBridge.exposeInMainWorld(
    ...exposeIpcProxy(ipcRenderer, [
        'Bluetooth',
        'CoinjoinBackend',
        'CoinjoinClient',
        'TrezorBlockchain',
        'TrezorConnect',
    ]),
);

const desktopApi = createDesktopApiBridge(ipcRenderer);
contextBridge.exposeInMainWorld('desktopApi', desktopApi);
contextBridge.exposeInMainWorld('desktopFlags', {
    // Restrict expose-store on codesign builds, because only E2E tests need it. Note that --state is intentionally allowed even on production.
    exposeStore: !isCodesignBuild() && hasSwitch('expose-store'),
    // Similarly restrict automation-tools, but only for consistency, because this one is primarily handled in suite/automation-tools/src/gate.ts
    automationTools: !isCodesignBuild() && hasSwitch('automation-tools'),
});

contextBridge.exposeInMainWorld('electronFind', {
    onShow: (callback: () => void) => ipcRenderer.on('find:show', callback),
    offShow: (callback: () => void) => ipcRenderer.removeListener('find:show', callback),
});
