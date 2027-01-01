/**
 * Tor feature (toggle, configure)
 */
import { captureException } from '@sentry/electron/main';
import { type ProxyConfig, session } from 'electron';
import path from 'path';

import { type BootstrapTorEvent, type HandshakeTorModule } from '@suite/desktop-app-api';
import { TorStatus } from '@suite/tor-types';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { getFreePort } from '@trezor/node-utils';
import { type BootstrapEvent } from '@trezor/request-manager';

import { ipcMain } from '../ipcMain';
import type { Dependencies } from './module';
import { isMainWindowUsable } from '../libs/isMainWindowUsable';
import { hasSwitch } from '../libs/process-switches';
import { TorExternalProcess } from '../libs/processes/TorExternalProcess';
import { TorProcess, type TorProcessStatus } from '../libs/processes/TorProcess';
import { app } from '../typed-electron';

// @sentry/electron >= 7.15 sends every envelope, including from renderers, through its own session instead of default session.
// Unfortunately, it is not exported, it's hardcoded: https://github.com/getsentry/sentry-electron/blob/d1b000e78fd86476f49e6fec4207385a60196b09/src/main/transports/electron-net.ts#L36-L49
// Must be kept in sync on SDK upgrades, otherwise Sentry reporting might break.
const SENTRY_SESSION_PARTITION = 'sentry-electron';

const load = async ({ mainWindowProxy, store, mainThreadEmitter, logger }: Dependencies) => {
    const initialSettings = store.getTorSettings();

    const freePorts = await getFreePort(2);
    const torPort = freePorts[0] ?? 0;
    const controlPort = freePorts[1] ?? 0;
    store.setTorSettings({
        ...initialSettings,
        port: torPort,
        controlPort,
        torDataDir: path.join(app.getPath('userData'), 'tor'),
    });

    const settings = store.getTorSettings();

    const bundledTorProcess = new TorProcess({
        options: {
            host: settings.host,
            port: settings.port,
            controlPort: settings.controlPort,
            torDataDir: settings.torDataDir,
        },
        logger,
    });

    const externalTorProcess = new TorExternalProcess({
        host: settings.host,
        port: settings.externalPort,
    });

    const getTarget = () => {
        const { useExternalTor } = store.getTorSettings();

        if (useExternalTor) {
            return externalTorProcess;
        }

        return bundledTorProcess;
    };

    const updateTorPort = (port: number) => {
        store.setTorSettings({ ...store.getTorSettings(), port });
    };

    const setProxy = async (proxyConfig: ProxyConfig) => {
        logger.info('tor', `Setting proxy rules to "${proxyConfig.proxyRules ?? 'default'}"`);
        const proxiedSessions = [
            session.defaultSession,
            // Including network session of electron auto-updater in the Tor proxy.
            session.fromPartition('electron-updater'),
            session.fromPartition(SENTRY_SESSION_PARTITION),
        ];

        await Promise.all(
            proxiedSessions.map(async proxiedSession => {
                await proxiedSession.setProxy(proxyConfig);
                // Otherwise a pooled keep-alive socket opened under the previous rule could be
                // reused, e.g. a direct one from before Tor was turned on at runtime.
                await proxiedSession.closeAllConnections();
            }),
        );
    };

    const getProxySettings = (shouldEnableTor: boolean) => {
        const { useExternalTor, port, host, externalPort } = store.getTorSettings();

        return shouldEnableTor
            ? {
                  uri: `socks://${host}:${useExternalTor ? externalPort : port}`,
              }
            : { uri: '' };
    };
    const handleTorProcessStatus = (status: TorProcessStatus, shouldEnableTor: boolean) => {
        const { useExternalTor } = store.getTorSettings();
        let type: TorStatus;

        // 1. Check for Disabled state:
        if (shouldEnableTor === false) {
            type = TorStatus.Disabled;
        }
        // 2. Check for Enabled state (only if not Disabled):
        //    It's Enabled if:
        //    a) We are using External Tor and user is responsible for running the service.
        //    b) We are using Internal Tor and the service is confirmed ready (`status.service`).
        else if (useExternalTor || status.service) {
            // Since we passed the first `if`, `shouldEnableTor` must be true here.
            type = TorStatus.Enabled;
        }
        // 3. Otherwise, it must be Enabling:
        //    If it's supposed to be shouldEnableTor (`shouldEnableTor` is true) but isn't fully Enabled yet.
        else {
            type = TorStatus.Enabling;
        }

        mainThreadEmitter.emit('module/tor-status-update', type);
        mainWindowProxy.getInstance()?.webContents.send('tor/status', {
            type,
        });
    };

    const handleBootstrapEvent = (bootstrapEvent: BootstrapEvent) => {
        const mainWindow = mainWindowProxy.getInstance();

        // Main Suite window was closed, no point in responding with IPC event.
        if (!isMainWindowUsable(mainWindow)) return;

        if (bootstrapEvent.type === 'slow') {
            mainWindow.webContents.send('tor/bootstrap', {
                type: 'slow',
            });
        }
        if (bootstrapEvent.type === 'progress') {
            logger.info(
                'tor',
                `Bootstrap - ${bootstrapEvent.progress || ''}% - ${bootstrapEvent.summary || ''}`,
            );

            const event: BootstrapTorEvent = {
                type: 'progress',
                summary: bootstrapEvent.summary || '',
                progress: {
                    current: Number(bootstrapEvent.progress),
                    total: 100,
                },
            };

            mainWindow.webContents.send('tor/bootstrap', event);
        }
    };

    const createFakeBootstrapProcess = () => {
        let progress = 0;
        const duration = 3_000;
        // update progress every 300ms.
        const interval = 300;

        const increment = (100 / duration) * interval;
        const intervalId = setInterval(() => {
            progress += increment;
            if (progress >= 100) {
                progress = 100;
                clearInterval(intervalId);
            }
            handleBootstrapEvent({
                type: 'progress',
                progress: `${progress}`,
                summary: 'Using External Tor fake progress',
            });
        }, interval);
    };

    let stopping = false;
    const setupTor = async (shouldEnableTor: boolean, background = false): Promise<void> => {
        if (stopping) return;
        const target = getTarget();
        const { useExternalTor, externalPort, host } = store.getTorSettings();

        let isTorRunning = false;
        try {
            const status = await target.status();
            isTorRunning = status.process;
            logger.info('tor', `Current Tor status: ${isTorRunning ? 'Running' : 'Stopped'}`);
        } catch (statusError) {
            logger.error('Failed to get Tor status:', statusError);
        }

        if (shouldEnableTor === isTorRunning && !useExternalTor) {
            return;
        }

        if (shouldEnableTor) {
            if (useExternalTor) {
                target.updatePort(externalPort);
            }
            const port = target.getPort();
            updateTorPort(port);
            const proxyRules = `socks5://${host}:${port}`;
            await setProxy({ proxyRules });
            target.torController.on('bootstrap/event', handleBootstrapEvent);

            try {
                if (useExternalTor) {
                    await target.start();
                    if (!background) createFakeBootstrapProcess();
                } else {
                    await target.start();
                }
            } catch (error) {
                mainWindowProxy.getInstance()?.webContents.send('tor/bootstrap', {
                    type: 'error',
                    message: error.message,
                });
                // When there is error does not mean that the process is stop,
                // so we make sure to stop it so we are able to restart it.
                await target.stop();

                if (background || stopping) throw error;

                // Keep the existing UI retry loop. Background retries are driven by the next check.
                return setupTor(shouldEnableTor);
            } finally {
                target.torController.removeAllListeners();
            }
        } else {
            mainWindowProxy.getInstance()?.webContents.send('tor/status', {
                type: TorStatus.Disabling,
            });
            // Without Tor, restore the system proxy, which is Electron's default.
            await setProxy({ mode: 'system' });
            target.torController.stop();
            await target.stop();
        }
    };

    type ChangeTorSettingsParams = { useExternalTor: boolean; externalPort: number };

    ipcMain.handle(
        'tor/change-settings',
        (_, { useExternalTor, externalPort }: ChangeTorSettingsParams) => {
            try {
                if (!Number.isInteger(externalPort) || externalPort < 1 || externalPort > 65535) {
                    return { success: false, error: 'Invalid port' };
                }

                store.setTorSettings({
                    ...store.getTorSettings(),
                    useExternalTor,
                    externalPort,
                });

                return { success: true };
            } catch (error) {
                return { success: false, error };
            } finally {
                mainWindowProxy
                    .getInstance()
                    ?.webContents.send('tor/settings', store.getTorSettings());
            }
        },
    );

    ipcMain.handle('tor/get-settings', () => {
        try {
            return { success: true, payload: store.getTorSettings() };
        } catch (error) {
            return { success: false, error };
        }
    });

    let backgroundSetup: Promise<void> | undefined;
    const startBackground = () => {
        backgroundSetup ??= setupTor(true, true).catch(error => {
            backgroundSetup = undefined;
            throw error;
        });

        return backgroundSetup;
    };

    ipcMain.handle('tor/toggle', async (_, shouldEnableTor: boolean) => {
        logger.info('tor', `Toggling ${shouldEnableTor ? 'ON' : 'OFF'}`);

        try {
            store.setTorSettings({ ...store.getTorSettings(), running: shouldEnableTor });

            const startedAtLogin = backgroundSetup;
            backgroundSetup = undefined;
            if (startedAtLogin) await startedAtLogin;
            if (!startedAtLogin || !shouldEnableTor) await setupTor(shouldEnableTor);

            // After setupTor we can assume TOR is available so we set the proxy of the backends.
            const proxySettings = getProxySettings(shouldEnableTor);
            await TrezorBlockchain.updateSettings({ proxy: proxySettings });

            logger.info(
                'tor',
                `${shouldEnableTor ? 'Enabled' : 'Disabled'} proxy ${proxySettings.uri}`,
            );
        } catch (error) {
            // When `setupTor` fails to initialize we do not want to dissable it
            const loggerMessage = shouldEnableTor
                ? `Failed to start: ${error.message}`
                : `Failed to stop: ${error.message}`;

            logger.error('tor', loggerMessage);
            captureException(error);

            const errorMessage = shouldEnableTor ? 'FAILED_TO_ENABLE_TOR' : 'FAILED_TO_DISABLE_TOR';

            return { success: false, error: errorMessage };
        }

        // Once Tor is toggled it renderer should know the new status.
        const status = await getTarget().status();
        handleTorProcessStatus(status, shouldEnableTor);

        return { success: true };
    });

    // Handle event emitted by request-interceptor module
    let lastCircuitResetTime = -Infinity;
    const socksTimeout = 30000; // this value reflects --SocksTimeout flag set by TorController config
    mainThreadEmitter.on('module/reset-tor-circuits', event => {
        if (store.getTorSettings().useExternalTor) {
            logger.debug('tor', `Ignore circuit reset. Running External Tor without Control Port.`);

            return;
        }
        const lastResetDiff = performance.now() - lastCircuitResetTime;
        if (lastResetDiff > socksTimeout) {
            logger.debug('tor', `Close active circuits. Triggered by identity ${event.identity}`);
            lastCircuitResetTime = performance.now();
            getTarget().torController.closeActiveCircuits();
        } else {
            logger.debug(
                'tor',
                `Ignore circuit reset. Triggered by identity ${event.identity} Last reset: ${lastResetDiff}ms. ago`,
            );
        }
    });

    ipcMain.on('tor/get-status', async () => {
        const { running } = store.getTorSettings();
        logger.debug('tor', `Getting status (${running ? 'ON' : 'OFF'})`);
        const status = await getTarget().status();
        handleTorProcessStatus(status, running);
    });

    if (hasSwitch('tor')) {
        logger.info('tor', 'Tor enabled by command line option.');
        store.setTorSettings({ ...store.getTorSettings(), running: true });
    }

    return {
        startBackground,
        stop: () => {
            stopping = true;

            return getTarget().stop();
        },
    };
};

export const init = (dependencies: Dependencies) => {
    let loading: ReturnType<typeof load> | undefined;
    const ensureLoaded = () =>
        (loading ??= load(dependencies).catch(error => {
            loading = undefined;
            throw error;
        }));
    let loaded = false;
    const startBackground = async () => {
        const module = await ensureLoaded();
        if (!loaded) await module.startBackground();
    };
    const onLoad = async (): Promise<HandshakeTorModule> => {
        if (loaded) return { shouldRunTor: false };
        await ensureLoaded();
        loaded = true;

        return { shouldRunTor: dependencies.store.getTorSettings().running };
    };
    const onQuit = async () => {
        if (loading) await (await loading).stop();
    };

    return { onLoad, onQuit, startBackground };
};
