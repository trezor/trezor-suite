export type {
    MessageSeed,
    DesktopApi,
    MainChannels,
    RendererChannels,
    InvokeChannels,
} from './api';
export type { SendMethod, ListenerMethod, InvokeMethod, HandleMethod } from './methods';
export type { StrictIpcMain, StrictIpcRenderer, StrictBrowserWindow } from './ipc';
export type {
    SuiteThemeVariant,
    SystemLocale,
    UpdateInfo,
    UpdateProgress,
    InvokeResult,
    HandshakeClient,
    HandshakeElectron,
    HandshakeEvent,
    BootstrapTorEvent,
    TorStatusEvent,
    HandshakeTorModule,
    BridgeSettings,
    ConnectPopupResponse,
    Status,
    TorSettings,
    TraySettings,
    InAppBrowserBounds,
    InAppBrowserHostEvent,
    InAppBrowserOpenPayload,
} from './messages';
export { inAppBrowserBounds, inAppBrowserOpenPayload } from './messages';

export { type DesktopApiDep, injectDesktopApi } from './desktopApiDependency';
export { messageContextSchema, messagePreferencesSchema } from './messageSystem';
