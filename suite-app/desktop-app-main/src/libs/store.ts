import ElectronStore from 'electron-store';

import { type SuiteThemeVariant } from '@suite/desktop-app-api';
import type { MessageSeed } from '@suite-common/message-system-core';

import { getInitialWindowSize } from './screen';

type OnDidChangeCallback<T> = (newValue?: T, oldValue?: T) => void;
type Unsubscribe = () => void;

export type WinBoundsCoords = WinBounds & {
    x?: number;
    y?: number;
};

export class Store {
    private static instance: Store;
    private readonly store: ElectronStore<{
        messageSystem: { confirmed: true; seed: MessageSeed };
        winBounds: WinBoundsCoords;
        updateSettings: UpdateSettings;
        themeSettings: SuiteThemeVariant;
        torSettings: TorSettings;
        bridgeSettings: BridgeSettings;
        traySettings: TraySettings;
        connectSettings: ElectronConnectSettings;
        bioAuthSettings: BioAuthSettings;
        mcpSettings: McpSettings;
        isDebugModeActive: boolean;
    }>;

    private constructor() {
        this.store = new ElectronStore();
    }

    public static getStore(): Store {
        if (!Store.instance) {
            Store.instance = new Store();
        }

        return Store.instance;
    }

    public getMessageSystem(): MessageSeed | undefined {
        const saved = this.store.get('messageSystem');

        if (saved?.confirmed !== true || !saved.seed) return;
        const { configSource, currentSequence, signedConfig } = saved.seed;
        if (configSource !== 'local' && configSource !== 'remote') return;

        return { configSource, currentSequence, signedConfig };
    }
    public saveMessageSystem(seed: MessageSeed) {
        this.store.set('messageSystem', { confirmed: true, seed });
    }
    public resetMessageSystem() {
        this.store.delete('messageSystem');
    }

    public getWinBounds() {
        return this.store.get('winBounds', getInitialWindowSize());
    }

    public setWinBounds(winBounds: WinBoundsCoords) {
        // save only non zero dimensions
        if (winBounds.width > 0 && winBounds.height > 0) {
            this.store.set('winBounds', winBounds);
        }
    }

    public getUpdateSettings() {
        return this.store.get('updateSettings', {
            allowPrerelease: false,
            isAutomaticUpdateEnabled: false,
        });
    }

    public setUpdateSettings(updateSettings: UpdateSettings) {
        this.store.set('updateSettings', updateSettings);
    }

    public getThemeSettings() {
        return this.store.get('themeSettings', 'system');
    }

    public setThemeSettings(themeSettings: SuiteThemeVariant) {
        this.store.set('themeSettings', themeSettings);
    }

    public getTorSettings() {
        return this.store.get('torSettings', {
            running: false,
            port: 9050,
            controlPort: 9051,
            host: '127.0.0.1',
            useExternalTor: false,
            externalPort: 9050,
            torDataDir: '',
        });
    }

    public setTorSettings(torSettings: TorSettings) {
        this.store.set('torSettings', torSettings);
    }

    public onTorSettingsChange(callback: OnDidChangeCallback<TorSettings>): Unsubscribe {
        return this.store.onDidChange('torSettings', callback);
    }

    public getBridgeSettings() {
        return this.store.get('bridgeSettings', {
            doNotStartOnStartup: false,
        });
    }

    public setBridgeSettings(bridgeSettings: BridgeSettings) {
        this.store.set('bridgeSettings', bridgeSettings);
    }

    public getTraySettings() {
        return this.store.get('traySettings', {
            showOnTray: false,
        });
    }

    public setTraySettings(traySettings: TraySettings) {
        this.store.set('traySettings', traySettings);
    }

    public getConnectSettings() {
        return this.store.get('connectSettings', {
            disableWs: false,
            autoStartDontAskAgain: false,
            hasUsedConnectWs: false,
        });
    }

    public setConnectSettings(connectSettings: Partial<ElectronConnectSettings>) {
        this.store.set('connectSettings', {
            ...this.store.get('connectSettings'),
            ...connectSettings,
        });
    }

    public getBioAuthSettings() {
        // back-compatibility: previously stored in redux, now in electron store. this is the reason why we don't setup default explicitly but keep it undefined,
        // after the first start of the application, this value should be set to the old stored value.
        return this.store.get('bioAuthSettings', { enabled: undefined });
    }

    public setBioAuthSettings(bioAuthSettings: Partial<BioAuthSettings>) {
        this.store.set('bioAuthSettings', {
            ...this.store.get('bioAuthSettings'),
            ...bioAuthSettings,
        });
    }

    public onBioAuthSettingsChange(callback: OnDidChangeCallback<BioAuthSettings>): Unsubscribe {
        return this.store.onDidChange('bioAuthSettings', callback);
    }

    public getMcpSettings() {
        return this.store.get('mcpSettings', {
            enabled: false,
            port: 21340,
        });
    }

    public setMcpSettings(mcpSettings: Partial<McpSettings>) {
        this.store.set('mcpSettings', {
            ...this.getMcpSettings(),
            ...mcpSettings,
        });
    }

    public getIsDebugModeActive() {
        return this.store.get('isDebugModeActive', false);
    }

    public setIsDebugModeActive(isDebugModeActive: boolean) {
        this.store.set('isDebugModeActive', isDebugModeActive);
    }

    /** Deletes all items from the store. */
    public clear() {
        this.store.clear();
    }
}
