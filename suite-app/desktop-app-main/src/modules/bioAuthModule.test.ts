import { systemPreferences } from 'electron';

import { initBioAuthModule } from './bioAuthModule';

jest.mock('electron', () => ({
    systemPreferences: {
        canPromptTouchID: jest.fn(() => true),
        promptTouchID: jest.fn(() => Promise.resolve()),
    },
}));

jest.mock('@suite/desktop-app-native-bindings', () => ({ createWinHelloManager: jest.fn() }));

jest.mock('@trezor/env-utils', () => ({
    isMacOs: () => true,
    isWindows: () => false,
    isLinux: () => false,
}));

const handlers: Record<string, (...args: any[]) => any> = {};
jest.mock('../ipcMain', () => ({
    ipcMain: {
        handle: (channel: string, handler: (...args: any[]) => any) => {
            handlers[channel] = handler;
        },
    },
}));

const DAY_MS = 24 * 60 * 60 * 1000;

describe('bioAuthModule', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        (systemPreferences.promptTouchID as jest.Mock).mockResolvedValue(undefined);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('starts 24-hour re-validation when enabled after a successful validation', async () => {
        let settingsListener: (settings: { enabled: boolean }) => void = () => {};
        const store: any = {
            getBioAuthSettings: () => ({ enabled: false }),
            setBioAuthSettings: jest.fn(),
            onBioAuthSettingsChange: (cb: typeof settingsListener) => {
                settingsListener = cb;

                return () => {};
            },
        };
        const send = jest.fn();
        const mainWindowProxy: any = {
            getInstance: () => ({ webContents: { send } }),
            on: jest.fn(),
        };
        const logger: any = {
            info: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            debug: jest.fn(),
        };

        const { onLoad, onQuit } = initBioAuthModule({ mainWindowProxy, store, logger });
        await onLoad();

        // renderer validates first, then stores enabled: true
        await handlers['bio-auth/validate-bio-auth']({}, {});
        settingsListener({ enabled: true });
        expect(handlers['bio-auth/get-validation-status']()).toBe(true);
        send.mockClear();

        jest.advanceTimersByTime(DAY_MS + 1000);

        expect(send).toHaveBeenCalledWith('bio-auth/validation-status-changed', false);
        expect(handlers['bio-auth/get-validation-status']()).toBe(false);
        onQuit();
    });
});
