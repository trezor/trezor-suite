import { type UpdateDownloadedEvent, type UpdateInfo, autoUpdater } from 'electron-updater';

import { type Dependencies } from './module';

const mockIpcListeners: Record<string, (...args: any[]) => void> = {};

jest.mock('electron-updater', () => ({
    autoUpdater: Object.assign(new (jest.requireActual('events').EventEmitter)(), {
        autoInstallEvent: 'onQuit',
        checkForUpdates: jest.fn(),
        downloadUpdate: jest.fn(() => new Promise(() => {})),
        setFeedURL: jest.fn(),
    }),
    CancellationToken: class {
        cancelled = false;
        cancel = jest.fn(() => {
            this.cancelled = true;
        });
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
    beforeEach(async () => {
        autoUpdater.removeAllListeners();
        jest.mocked(autoUpdater.downloadUpdate).mockClear();
        autoUpdater.autoInstallEvent = 'onQuit';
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
                setUpdateSettings: jest.fn(),
            },
            logger: { info: jest.fn(), warn: jest.fn() },
        } as unknown as Dependencies);
    });

    it('cancels the running download even after another check found an update', async () => {
        const download = Promise.resolve({ updateFile: 'update' });
        jest.mocked(autoUpdater.downloadUpdate)
            .mockReturnValueOnce(download)
            .mockReturnValueOnce(download);
        const updateInfo = { version: '26.2.0' } as UpdateInfo;
        autoUpdater.emit('update-available', updateInfo);
        autoUpdater.emit('update-available', updateInfo);

        mockIpcListeners['update/cancel']?.();

        // electron-updater listens only to the token that started the running download.
        const runningDownloadToken = jest.mocked(autoUpdater.downloadUpdate).mock.calls[0]?.[0];
        expect(runningDownloadToken?.cancel).toHaveBeenCalledTimes(1);
        await download;
    });

    const turnAutomaticUpdatesOffAndOn = () => {
        mockIpcListeners['update/set-automatic-update-enabled']?.({}, false);
        mockIpcListeners['update/set-automatic-update-enabled']?.({}, true);
    };

    it('installs on quit again after automatic updates are turned off and on', () => {
        turnAutomaticUpdatesOffAndOn();

        expect(autoUpdater.autoInstallEvent).toBe('onQuit');
    });

    const downloadManually = (newerOffer?: string) => {
        mockIpcListeners['update/set-automatic-update-enabled']?.({}, false);
        const downloadedFile = '/pending/Trezor-Suite-26.2.0.AppImage';
        jest.mocked(autoUpdater.downloadUpdate)
            .mockClear()
            .mockResolvedValue({ updateFile: downloadedFile });
        autoUpdater.emit('update-available', { version: '26.2.0' } as UpdateInfo);
        mockIpcListeners['update/download']?.();
        if (newerOffer) {
            autoUpdater.emit('update-available', { version: newerOffer } as UpdateInfo);
        }
        autoUpdater.emit('update-downloaded', {
            version: '26.2.0',
            downloadedFile,
        } as UpdateDownloadedEvent);
    };

    it('does not download a newer offer in place of the chosen version on quit', async () => {
        downloadManually('26.3.0');
        await new Promise(setImmediate);
        jest.mocked(autoUpdater.checkForUpdates).mockClear();

        mockIpcListeners['update/set-auto-install-on-app-quit']?.();

        expect(autoUpdater.downloadUpdate).toHaveBeenCalledTimes(1);
        expect(autoUpdater.autoInstallEvent).toBe('manual');
        expect(autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1);
    });

    it.each(['before', 'after'])(
        'prepares the install once when clicked %s the download settles',
        async timing => {
            downloadManually();
            if (timing === 'after') {
                await new Promise(setImmediate);
            }

            mockIpcListeners['update/set-auto-install-on-app-quit']?.();
            mockIpcListeners['update/set-auto-install-on-app-quit']?.();

            // Until the promise settles, electron-updater would only return the first download again.
            if (timing === 'before') {
                expect(autoUpdater.downloadUpdate).toHaveBeenCalledTimes(1);
            }
            await new Promise(setImmediate);
            expect(autoUpdater.downloadUpdate).toHaveBeenCalledTimes(2);
            expect(autoUpdater.autoInstallEvent).toBe('onQuit');
        },
    );

    describe('leaving early access with a downloaded update', () => {
        const leaveEarlyAccess = async (isInStableChannel: boolean) => {
            jest.spyOn(global, 'fetch').mockResolvedValue(
                new Response('signature', { status: isInStableChannel ? 200 : 404 }),
            );
            autoUpdater.emit('update-downloaded', {
                version: '26.2.0',
                downloadedFile: '/pending/Trezor-Suite-26.2.0.AppImage',
            } as UpdateDownloadedEvent);

            mockIpcListeners['update/allow-prerelease']?.({}, false);
            await new Promise(setImmediate);
        };

        const { platform } = process;

        beforeAll(() => {
            Object.defineProperty(process, 'platform', { value: 'linux' });
        });

        afterAll(() => {
            Object.defineProperty(process, 'platform', { value: platform });
        });

        it('does not use a previous stable download to allow a late pre-release', async () => {
            mockIpcListeners['update/allow-prerelease']?.({}, true);
            const downloadedFile = '/pending/Trezor-Suite-26.2.0.AppImage';
            jest.mocked(autoUpdater.downloadUpdate).mockResolvedValueOnce({
                updateFile: downloadedFile,
            });
            autoUpdater.emit('update-available', { version: '26.2.0' } as UpdateInfo);
            autoUpdater.emit('update-downloaded', {
                version: '26.2.0',
                downloadedFile,
            } as UpdateDownloadedEvent);
            await new Promise(setImmediate);

            jest.spyOn(global, 'fetch').mockImplementation(url =>
                Promise.resolve(
                    new Response('signature', {
                        status: String(url).endsWith('26.2.0.AppImage.asc') ? 200 : 404,
                    }),
                ),
            );
            autoUpdater.emit('update-available', { version: '26.3.0' } as UpdateInfo);
            mockIpcListeners['update/allow-prerelease']?.({}, false);
            // The updater can finish moving the file after its last cancellation check.
            autoUpdater.emit('update-downloaded', {
                version: '26.3.0',
                downloadedFile: '/pending/Trezor-Suite-26.3.0.AppImage',
            } as UpdateDownloadedEvent);
            await new Promise(setImmediate);

            expect(autoUpdater.autoInstallEvent).toBe('manual');
        });

        it('does not install a pre-release on quit', async () => {
            await leaveEarlyAccess(false);

            expect(autoUpdater.autoInstallEvent).toBe('manual');
        });

        it('does not install a pre-release after automatic updates are turned off and on', async () => {
            await leaveEarlyAccess(false);
            turnAutomaticUpdatesOffAndOn();

            expect(autoUpdater.autoInstallEvent).toBe('manual');
        });

        it('still installs a stable version on quit', async () => {
            await leaveEarlyAccess(true);

            expect(autoUpdater.autoInstallEvent).toBe('onQuit');
        });
    });
});
