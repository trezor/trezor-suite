import {
    type BrowserWindow,
    type Event,
    type IpcRenderer,
    type Session,
    type WebContents,
    app as baseElectronApp,
    ipcRenderer as baseIpcRenderer,
} from 'electron';

import type * as desktopApi from '@suite/desktop-app-api';

export type StrictIpcRenderer = desktopApi.StrictIpcRenderer<
    Omit<IpcRenderer, 'invoke' | 'send'>,
    Event
>;

export type StrictBrowserWindow = desktopApi.StrictBrowserWindow<BrowserWindow, WebContents>;

type PermissionRequestHandler = NonNullable<Parameters<Session['setPermissionRequestHandler']>[0]>;
type PermissionCheckHandler = NonNullable<Parameters<Session['setPermissionCheckHandler']>[0]>;

// Electron declares these only inline in the handler signatures.
export type ElectronPermission = Parameters<PermissionRequestHandler>[1];
export type ElectronPermissionCheckDetails = Parameters<PermissionCheckHandler>[3];

export const app = baseElectronApp;

export const ipcRenderer: StrictIpcRenderer = baseIpcRenderer;
