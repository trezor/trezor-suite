import { type UpdateInfo, autoUpdater } from 'electron-updater';

import { type Dependencies } from './module';

const mockIpcListeners: Record<string, (...args: any[]) => void> = {};

jest.mock('electron-updater', () => ({
    autoUpdater: Object.assign(new (jest.requireActual('events').EventEmitter)(), {
        downloadUpdate: jest.fn(() => new Promise(() => {})),
        setFeedURL: jest.fn(),
    }),
    CancellationToken: class {
        cancel = jest.fn();
    },
}));

jest.mock('@sentry/electron/main', () => ({ captureMessage: jest.fn() }));

jest.mock('../ipcMain', () => ({
    ipcMain: {
        on: (channel: string, listener: (...args: any[]) => void) => {
            mockIpcListeners[channel] = listener;
        },
    },
}));

jest.mock('../typed-electron', () => ({ app: { getVersion: () => '26.1.0' } }));

describe('auto-updater', () => {
    beforeAll(async () => {
        // The module throws on import without the key.
        process.env.APP_PUBKEY = 'public-key';
        const { init } = await import('./auto-updater');

        init({
            mainWindowProxy: { getInstance: () => undefined },
            store: {
                getUpdateSettings: () => ({
                    allowPrerelease: false,
                    isAutomaticUpdateEnabled: true,
                }),
            },
            logger: { info: jest.fn(), warn: jest.fn() },
        } as unknown as Dependencies);
    });

    it('cancels the running download even after another check found an update', () => {
        const updateInfo = { version: '26.2.0' } as UpdateInfo;
        autoUpdater.emit('update-available', updateInfo);
        autoUpdater.emit('update-available', updateInfo);

        mockIpcListeners['update/cancel']?.();

        // electron-updater listens only to the token that started the running download.
        const runningDownloadToken = jest.mocked(autoUpdater.downloadUpdate).mock.calls[0]?.[0];
        expect(runningDownloadToken?.cancel).toHaveBeenCalledTimes(1);
    });
});
