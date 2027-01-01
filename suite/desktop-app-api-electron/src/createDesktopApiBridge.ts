import type { IpcRendererEvent } from 'electron';

import {
    type DesktopApi,
    type RendererChannels,
    type StrictIpcRenderer,
    inAppBrowserBounds,
    inAppBrowserOpenPayload,
} from '@suite/desktop-app-api';
import { appsEmbeddingEntryId } from '@suite-common/apps-embedding';

import * as validation from './validation';

// ipcRenderer.on listener appends additional param `event: Electron.IpcRendererEvent`
const omitElectronEvent = <
    On extends (channel: any, listener: (_: any, ...arg: any[]) => void) => void, // interface of ipcRenderer.on/once
    Channel extends keyof RendererChannels,
    Listener extends (...args: any[]) => any,
>(
    on: On,
    channel: Channel,
    listener: Listener,
) => {
    if (validation.isValidChannel(channel)) on(channel, (_, ...args) => listener(...args)); // call listener without event
};

export const createDesktopApiBridge = <R extends StrictIpcRenderer<any, IpcRendererEvent>>(
    ipcRenderer: R,
): DesktopApi => ({
    available: true,
    checkMessageSystem: () => ipcRenderer.send('message-system/check'),
    confirmAnalyticsDecision: enabled => ipcRenderer.send('message-system/decision', enabled),
    resetMessageSystem: () => ipcRenderer.send('message-system/reset'),
    messageSystemConfig: {
        context: value => ipcRenderer.send('message-system/context', value),
        intent: value => ipcRenderer.send('message-system/intent', value),
        connect: async (
            { currentSequence, signedConfig, configSource, dismissedMessages },
            receive,
        ) => {
            let latest = -1;
            const accept = ({ revision, state }: RendererChannels['message-system/snapshot']) => {
                if (revision <= latest) return;
                latest = revision;
                receive(state);
            };
            ipcRenderer.removeAllListeners('message-system/snapshot');
            ipcRenderer.on('message-system/snapshot', (_, snapshot) => accept(snapshot));
            accept(
                await ipcRenderer.invoke('message-system/connect', {
                    currentSequence,
                    signedConfig,
                    configSource,
                    dismissedMessages,
                }),
            );
        },
    },
    on: (channel, listener) =>
        omitElectronEvent(ipcRenderer.on.bind(ipcRenderer), channel, listener),
    once: (channel, listener) =>
        omitElectronEvent(ipcRenderer.once.bind(ipcRenderer), channel, listener),
    removeAllListeners: channel => {
        if (validation.isValidChannel(channel)) ipcRenderer.removeAllListeners(channel);
    },

    // App
    appRestart: () => ipcRenderer.send('app/restart'),
    appFocus: () => ipcRenderer.send('app/focus'),
    appHide: () => ipcRenderer.send('app/hide'),
    appAutoStart: (enabled: boolean) => ipcRenderer.send('app/auto-start', enabled),
    getAppAutoStartIsEnabled: () => ipcRenderer.invoke('app/auto-start/is-enabled'),
    appAutoStartPopupAck: () => ipcRenderer.invoke('app/auto-start/popup-ack'),
    appAutoStartPopupResponse: response =>
        ipcRenderer.invoke('app/auto-start/popup-response', response),
    appIsVisible: () => ipcRenderer.invoke('app/is-visible'),
    appIsFullScreen: () => ipcRenderer.invoke('app/is-fullscreen'),

    // Auto-updater
    checkForUpdates: ({ isManual }) => {
        if (validation.isPrimitive('boolean', isManual))
            ipcRenderer.send('update/check', { isManual });
    },
    downloadUpdate: () => ipcRenderer.send('update/download'),
    installUpdate: () => ipcRenderer.send('update/install'),
    cancelUpdate: () => ipcRenderer.send('update/cancel'),
    allowPrerelease: value => {
        if (validation.isPrimitive('boolean', value))
            ipcRenderer.send('update/allow-prerelease', value);
    },
    setAutomaticUpdateEnabled: value => {
        if (validation.isPrimitive('boolean', value)) {
            ipcRenderer.send('update/set-automatic-update-enabled', value);
        }
    },
    setAutoInstallOnAppQuit: () => {
        ipcRenderer.send('update/set-auto-install-on-app-quit');
    },

    // Theme
    themeChange: theme => {
        if (validation.isTheme(theme)) ipcRenderer.send('theme/change', theme);
    },

    // Client
    handshake: () => ipcRenderer.invoke('handshake/client'),
    loadModules: payload => ipcRenderer.invoke('handshake/load-modules', payload),
    loadTorModule: () => ipcRenderer.invoke('handshake/load-tor-module'),

    // Metadata
    metadataRead: options => {
        if (validation.isObject({ file: 'string' }, options)) {
            return ipcRenderer.invoke('metadata/read', options);
        }

        return Promise.resolve({ success: false, error: 'invalid params' });
    },
    metadataWrite: options => {
        if (validation.isObject({ file: 'string', content: 'string' }, options)) {
            return ipcRenderer.invoke('metadata/write', options);
        }

        return Promise.resolve({ success: false, error: 'invalid params' });
    },
    metadataGetFiles: () => ipcRenderer.invoke('metadata/get-files'),
    // HttpReceiver
    getHttpReceiverAddress: route => {
        if (validation.isPrimitive('string', route)) {
            return ipcRenderer.invoke('server/request-address', route);
        }

        return Promise.resolve(undefined);
    },

    // Tor
    getTorStatus: () => ipcRenderer.send('tor/get-status'),
    toggleTor: shouldEnableTor => {
        if (validation.isPrimitive('boolean', shouldEnableTor)) {
            return ipcRenderer.invoke('tor/toggle', shouldEnableTor);
        }

        return Promise.resolve({ success: false, error: 'invalid params' });
    },
    getTorSettings: () => ipcRenderer.invoke('tor/get-settings'),

    changeTorSettings: payload => {
        if (validation.isObject({ useExternalTor: 'boolean', externalPort: 'number' }, payload)) {
            return ipcRenderer.invoke('tor/change-settings', payload);
        }

        return Promise.resolve({ success: false, error: 'invalid params' });
    },

    // Store
    clearStore: () => ipcRenderer.send('store/clear'),

    // user-data
    clearUserData: () => ipcRenderer.invoke('user-data/clear'),
    openUserDataDirectory: (directory = '') => {
        if (validation.isPrimitive('string', directory)) {
            return ipcRenderer.invoke('user-data/open', directory);
        }

        return Promise.resolve({ success: false, error: 'invalid params' });
    },

    // Logger
    configLogger: config => {
        ipcRenderer.send('logger/config', config);
    },

    // Debug
    setDebugMode: isDebugModeActive => {
        if (validation.isPrimitive('boolean', isDebugModeActive)) {
            ipcRenderer.send('debug/set-mode', isDebugModeActive);
        }
    },

    // Bridge
    getBridgeStatus: () => ipcRenderer.invoke('bridge/get-status'),

    toggleBridge: () => ipcRenderer.invoke('bridge/toggle'),

    changeBridgeSettings: payload => {
        // Every field is optional: each Debug control (Run-on-startup, USB implementation) sends
        // only its own field as a Partial<BridgeSettings>, and the main process merges it into
        // the stored settings. Requiring doNotStartOnStartup here would reject the USB-only
        // payload as 'invalid params' and silently drop it.
        if (
            validation.isObject(
                {
                    doNotStartOnStartup: ['boolean', true],
                    usbImplementation: ['string', true],
                },
                payload,
            )
        ) {
            return ipcRenderer.invoke('bridge/change-settings', payload);
        }

        return Promise.resolve({ success: false, error: 'invalid params' });
    },

    getBridgeSettings: () => ipcRenderer.invoke('bridge/get-settings'),

    // Tray
    changeTraySettings: payload => {
        if (validation.isObject({ showOnTray: 'boolean' }, payload)) {
            return ipcRenderer.invoke('tray/change-settings', payload);
        }

        return Promise.resolve({ success: false, error: 'invalid params' });
    },
    getTraySettings: () => ipcRenderer.invoke('tray/get-settings'),

    // Connect popup
    connectPopupEnabled: () => ipcRenderer.invoke('connect-popup/enabled'),
    connectPopupSetEnabled: (enabled: boolean) => {
        if (validation.isPrimitive('boolean', enabled)) {
            ipcRenderer.invoke('connect-popup/set-enabled', enabled);
        }

        return Promise.resolve();
    },
    connectPopupReady: () => ipcRenderer.invoke('connect-popup/ready'),
    connectPopupResponse: response => ipcRenderer.invoke('connect-popup/response', response),

    openSystemSettings: settings => ipcRenderer.invoke('system/open-settings', settings),
    getSystemLocale: () => ipcRenderer.invoke('system/get-locale'),

    // bioAuth
    setBioAuthSettings: settings => ipcRenderer.invoke('bio-auth/set-bio-auth-settings', settings),
    getBioAuthSettings: () => ipcRenderer.invoke('bio-auth/get-bio-auth-settings'),
    validateBioAuth: payload => ipcRenderer.invoke('bio-auth/validate-bio-auth', payload),
    isBioAuthAvailable: () => ipcRenderer.invoke('bio-auth/is-bio-auth-available'),
    getBioAuthStatus: () => ipcRenderer.invoke('bio-auth/get-validation-status'),

    // safeStorage
    safeStoreEncrypt: ({ value }) => ipcRenderer.invoke('safe-storage/encrypt', { value }),
    safeStoreDecrypt: ({ value }) => ipcRenderer.invoke('safe-storage/decrypt', { value }),

    // MCP server
    mcpGetSettings: () => ipcRenderer.invoke('mcp/get-settings'),
    mcpSetEnabled: (enabled: boolean) => {
        if (validation.isPrimitive('boolean', enabled)) {
            return ipcRenderer.invoke('mcp/set-enabled', enabled);
        }

        return Promise.resolve();
    },
    mcpRegenerateToken: () => ipcRenderer.invoke('mcp/regenerate-token'),

    // In-app browser (debug-only)
    inAppBrowserOpenView: payload => {
        if (inAppBrowserOpenPayload.safeParse(payload).success) {
            return ipcRenderer.invoke('in-app-browser/open-view', payload);
        }

        validation.rejectInAppBrowserInvalidCall('open-view', payload);

        return Promise.resolve();
    },
    inAppBrowserCloseView: () => ipcRenderer.invoke('in-app-browser/close-view'),
    inAppBrowserSetBounds(bounds) {
        if (inAppBrowserBounds.safeParse(bounds).success) {
            return ipcRenderer.invoke('in-app-browser/set-bounds', bounds);
        }

        validation.rejectInAppBrowserInvalidCall('set-bounds', bounds);

        return Promise.resolve();
    },
    inAppBrowserSetVisible(visible: boolean) {
        if (validation.isPrimitive('boolean', visible)) {
            return ipcRenderer.invoke('in-app-browser/set-visible', visible);
        }

        validation.rejectInAppBrowserInvalidCall('set-visible', visible);

        return Promise.resolve();
    },
    inAppBrowserClearData(entryId) {
        if (appsEmbeddingEntryId.safeParse(entryId).success) {
            return ipcRenderer.invoke('in-app-browser/clear-data', entryId);
        }

        validation.rejectInAppBrowserInvalidCall('clear-data', entryId);

        return Promise.resolve({ success: false, error: 'invalid params' });
    },
    inAppBrowserGoBack: () => ipcRenderer.invoke('in-app-browser/go-back'),
    inAppBrowserGoForward: () => ipcRenderer.invoke('in-app-browser/go-forward'),
    inAppBrowserReload: () => ipcRenderer.invoke('in-app-browser/reload'),
    inAppBrowserToggleDevTools: () => ipcRenderer.invoke('in-app-browser/toggle-dev-tools'),
    inAppBrowserCanOpenDevTools: () => ipcRenderer.invoke('in-app-browser/can-open-dev-tools'),
});
