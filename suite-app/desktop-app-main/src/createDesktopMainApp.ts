import { app, session } from 'electron';

import type { HandshakeClient } from '@suite/desktop-app-api';
import { TorStatus } from '@suite/tor-types';
import { isMacOs } from '@trezor/env-utils';
import { createDeferred, resolveAfter } from '@trezor/utils';

import { handshakeAndHangDetect } from './handshake-and-hang-detect';
import { ipcMain } from './ipcMain';
import { processStatePatch, restartApp } from './libs/app-utils';
import { isAutoStartEnabled, promptForAutoStartBeforeQuit } from './libs/auto-start';
import { APP_NAME } from './libs/constants';
import { createElectronSessionInterceptor } from './libs/create-electron-session-interceptor';
import { createMainWindow } from './libs/createMainWindow';
import { type PowerSaveBlocker } from './libs/createPowerSaveBlocker';
import { getBuildInfo, getComputerInfo } from './libs/info';
import { isMainWindowUsable } from './libs/isMainWindowUsable';
import { loadIndex } from './libs/loadIndex';
import type { ILogger } from './libs/logger';
import { type MainWindowProxy } from './libs/main-window-proxy';
import { installNavigationLock } from './libs/navigationLock';
import { hasSwitch } from './libs/process-switches';
import { isValidProtocol } from './libs/protocol';
import { restrictDefaultSessionPermissions } from './libs/restrictDefaultSessionPermissions';
import { MIN_HEIGHT, MIN_WIDTH } from './libs/screen';
import { initSentry } from './libs/sentry';
import { Store } from './libs/store';
import { clearAppCache } from './libs/user-data';
import { type Dependencies, initBackgroundModules, initModules } from './modules';
// todo: why is this separated here? shoudlnt it be part of modules?
import { initBioAuthModule } from './modules/bioAuthModule';
import { isWebContentsOfInAppBrowser } from './modules/in-app-browser';
import { createMessageSystemOwner } from './modules/message-system';
import { mainThreadEmitter } from './modules/module';
import {
    getIsInterceptorInstalled,
    init as initRequestInterceptor,
} from './modules/request-interceptor';
import { init as initTorModule } from './modules/tor';

const HEADLESS_FIRST_ACQUISITION_TIMEOUT_MS = 5_000;

type DesktopMainAppDeps = {
    logger: ILogger;
    mainWindowProxy: MainWindowProxy;
    powerSaveBlocker: PowerSaveBlocker;
    randomBytes: (size: number) => Buffer;
};

export type DesktopMainApp = () => Promise<void>;

export const createDesktopMainApp =
    (deps: DesktopMainAppDeps): DesktopMainApp =>
    async () => {
        deps.logger.info('main', `Application starting`);

        // https://www.electronjs.org/docs/all#apprequestsingleinstancelock
        const singleInstance = app.requestSingleInstanceLock();
        if (!singleInstance) {
            deps.logger.warn('main', 'Second instance detected, quitting...');
            app.quit();

            return;
        }

        const store = Store.getStore();

        const cspNonce = deps.randomBytes(16).toString('base64');

        initSentry({ store, mainThreadEmitter });

        app.name = APP_NAME; // overrides @suite-app/desktop-app app name in menu

        // App is launched via custom protocol (macOS)
        // It is called always when custom protocol is invoked but it only works when app is launching
        // It has to be outside app.on('ready') because 'will-finish-launching' event is called before 'ready' event
        app.on('will-finish-launching', () => {
            app.on('open-url', (event, url) => {
                event.preventDefault();

                deps.logger.debug(
                    'custom-protocols',
                    'App is launched via custom protocol (macOS)',
                );
                global.customProtocolUrl = url;
            });
        });

        app.on('web-contents-created', (_, contents) => {
            installNavigationLock(contents, {
                isInAppBrowser: isWebContentsOfInAppBrowser,
                logger: deps.logger,
            });
        });

        ipcMain.on('app/restart', () => {
            deps.logger.info('main', 'App restart requested');
            mainThreadEmitter.emit('app/fully-quit');
            restartApp(deps);
        });

        // workaround for Electron 36 on older linux distros, still not resolved in 37
        // https://github.com/electron/electron/issues/46538#issuecomment-2808806722
        app.commandLine.appendSwitch('gtk-version', '3');

        await app.whenReady();

        restrictDefaultSessionPermissions({
            defaultSession: session.defaultSession,
            mainWindowProxy: deps.mainWindowProxy,
            logger: deps.logger,
        });

        // Daemon mode with no UI. Resolved before the modules load, because what the message
        // system acquisition is allowed to hold up depends on whether a window waits for it.
        const { wasOpenedAtLogin } = app.getLoginItemSettings();
        const daemon = hasSwitch('bridge-daemon') || wasOpenedAtLogin;
        const daemonShowUI = hasSwitch('bridge-daemon-show-ui'); // show UI immediately even in daemon mode
        const isHeadlessBoot = daemon && !daemonShowUI;

        const interceptor = createElectronSessionInterceptor();

        // Tor is bootstrapped only when the renderer asks for it, and `interceptFetch` proxies a
        // request only once Tor is running, so main must not reach the network on its own between
        // the launch and that point. A boot with `--tor` on a profile that never enabled Tor is
        // the leaking case: `torSettings.running` is still false there, so the switch is read too.
        // `undefined` until the tor module reports: before that only the switch can tell us Tor
        // is wanted. From then on the persisted setting is authoritative, because `--tor` is read
        // from argv and can never be cleared, so a user who disabled Tor after a failed bootstrap
        // would otherwise keep a process whose acquisition is postponed forever.
        let torStatus: TorStatus | undefined;
        mainThreadEmitter.on('module/tor-status-update', status => {
            torStatus = status;
        });
        const shouldUseTor = () =>
            torStatus === undefined
                ? hasSwitch('tor') || store.getTorSettings().running
                : store.getTorSettings().running;

        const messageSystem = createMessageSystemOwner({
            store,
            logger: deps.logger,
            isInterceptorInstalled: getIsInterceptorInstalled,
            isTorReady: () => !shouldUseTor() || torStatus === TorStatus.Enabled,
        });

        const moduleDependencies: Dependencies = {
            mainWindowProxy: deps.mainWindowProxy,
            store,
            interceptor,
            mainThreadEmitter,
            cspNonce,
            powerSaveBlocker: deps.powerSaveBlocker,
            logger: deps.logger,
            messageSystem,
        };

        // `createInterceptor()` is what makes a request from main Tor-aware and whitelist-checked,
        // so the request interceptor is initialized ahead of everything that can reach the
        // network - the message system acquisition and the background modules.
        initRequestInterceptor(moduleDependencies);

        messageSystem.loadPersistedConfig();
        // A second instance exits after notifying this process. Listen before waiting for
        // the first config so a launch or deeplink during that wait still opens the window.
        let waitForActivation: (() => Promise<void>) | undefined;
        if (isHeadlessBoot) {
            deps.logger.info('main', 'App is hidden, starting bridge only');
            app.dock?.hide(); // hide dock icon on macOS
            const waitForFullStart = createDeferred<void>();
            const handleFullStart = () => {
                // Initialize the UI when the second instance is opened
                deps.logger.warn('main', 'Second instance detected, initializing UI');
                waitForFullStart.resolve();
            };
            const openURL = (event: Electron.Event, url: string) => {
                // Handle deeplink in daemon mode
                event.preventDefault();
                deps.logger.warn('main', 'Custom protocol URL detected, initializing UI');
                global.customProtocolUrl = url;
                handleFullStart();
            };
            const handleSecondInstance = (_event: Electron.Event, argv: string[]) => {
                // Deeplink in daemon mode on Windows and Linux. The custom protocols module
                // listens for it only once the UI is initialized, too late for this instance.
                const protocols = process.env.PROTOCOLS as unknown as string[];
                const url = argv.find(arg => isValidProtocol(arg, protocols));
                if (url) global.customProtocolUrl = url;
                handleFullStart();
            };
            app.on('second-instance', handleSecondInstance);
            app.on('activate', handleFullStart);
            app.on('open-url', openURL);
            mainThreadEmitter.on('app/show', handleFullStart);
            waitForActivation = async () => {
                await waitForFullStart.promise;
                app.off('second-instance', handleSecondInstance);
                app.off('activate', handleFullStart);
                app.off('open-url', openURL);
                mainThreadEmitter.off('app/show', handleFullStart);
                app.dock?.show();
            };
        }

        // Only a headless boot waits for the first config. A later result still updates the gate.
        const firstAcquisition = messageSystem.startPolling();
        if (isHeadlessBoot) {
            await Promise.race([
                firstAcquisition,
                resolveAfter(HEADLESS_FIRST_ACQUISITION_TIMEOUT_MS),
            ]);
        }

        // Load bridge module first, it is required in both UI and daemon mode
        const { loadModules: loadBackgroundModules, quitModules: quitBackgroundModules } =
            initBackgroundModules(moduleDependencies);

        // todo:
        // @ts-expect-error ClientHanshake is no longer any. But I can't make loadmodules inner the same type since it called sooner
        const backgroundModulesResponse = await loadBackgroundModules(undefined);

        if (waitForActivation) {
            await waitForActivation();
        }

        // UI is opening
        const buildInfo = getBuildInfo();
        deps.logger.info('build', buildInfo);

        const computerInfo = getComputerInfo();
        deps.logger.debug('computer', computerInfo);

        const widthArg = parseInt(app.commandLine.getSwitchValue('width'), 10);
        const heightArg = parseInt(app.commandLine.getSwitchValue('height'), 10);
        const storedBounds = store.getWinBounds();
        const winBounds = {
            width: !isNaN(widthArg) ? Math.max(widthArg, MIN_WIDTH) : storedBounds.width,
            height: !isNaN(heightArg) ? Math.max(heightArg, MIN_HEIGHT) : storedBounds.height,
            x: storedBounds.x,
            y: storedBounds.y,
        };
        deps.logger.debug('init', `Create Browser Window (${winBounds.width}x${winBounds.height})`);

        // init modules
        const { loadModules, quitModules } = initModules(moduleDependencies);

        const reactivateWindow = () => {
            // Someone tried to run a second instance, we should focus our window.
            deps.logger.info('main', 'Second instance detected, focusing main window');
            let mainWindow = deps.mainWindowProxy.getInstance();
            if (!mainWindow || mainWindow.isDestroyed()) {
                deps.logger.info('main', 'Main window destroyed, recreating');
                mainWindow = createMainWindow({ winBounds, store, cspNonce, logger: deps.logger });
                deps.mainWindowProxy.setInstance(mainWindow);
            }

            app.dock?.show();
            if (isMacOs()) app.show();
            //if (!mainWindow.isVisible())
            mainWindow.show();
            //if (mainWindow.isMinimized())
            mainWindow.restore();
            app.focus();
            mainWindow.moveTop();
            mainWindow.focus();
        };
        app.on('second-instance', reactivateWindow);
        mainThreadEmitter.on('app/show', reactivateWindow);
        // restore window after click on the macOS Dock icon
        if (process.platform === 'darwin') {
            app.on('activate', reactivateWindow);
        }

        // create handler for handshake/load-modules
        const loadModulesResponse = (clientData: HandshakeClient) =>
            loadModules(clientData)
                .then(modulesResponse => ({
                    success: true as const,
                    payload: { ...modulesResponse, ...backgroundModulesResponse },
                }))
                .catch(err => ({
                    success: false as const,
                    error: err.message,
                }));

        // repeated during app lifecycle (e.g. Ctrl+R)
        ipcMain.handle('handshake/load-modules', (_, payload) => {
            // one time back-wards compatibility migration from redux to electron store. this can be deleted after some time
            // storageLoadBioAuth should be removed as well
            if (
                typeof store.getBioAuthSettings().enabled === 'undefined' &&
                typeof payload.legacyBioAuthEnabled === 'boolean'
            ) {
                store.setBioAuthSettings({ enabled: payload.legacyBioAuthEnabled });
            }

            return loadModulesResponse(payload);
        });

        // Tor module initializes separated from general `initModules` because Tor is different
        // since it is allowed to fail and then the user decides whether to `try again` or `disable`.
        const { onLoad: loadTorModule, onQuit: quitTorModule } = initTorModule(moduleDependencies);

        const { onLoad: loadBioAuthModule, onQuit: quitBioAuthModule } = initBioAuthModule({
            mainWindowProxy: deps.mainWindowProxy,
            store,
            logger: deps.logger,
        });

        loadBioAuthModule();

        ipcMain.handle('handshake/load-tor-module', () => loadTorModule());

        const quitAllModules = () => {
            messageSystem.stopPolling();

            return Promise.race([
                // await quitting all registered modules
                Promise.allSettled([quitModules(), quitTorModule(), quitBackgroundModules()]),
                // or timeout after 5s
                resolveAfter(5000),
            ]);
        };

        let readyToQuit = false;
        let stoppingDaemon = false;
        mainThreadEmitter.on('app/fully-quit', () => {
            stoppingDaemon = true;
        });
        app.on('before-quit', async event => {
            if (readyToQuit) return;
            event.preventDefault();
            quitBioAuthModule();

            const mainWindow = deps.mainWindowProxy.getInstance();
            const windowExists =
                isMainWindowUsable(mainWindow) &&
                mainWindow.isClosable() &&
                (!isMacOs() || !app.isHidden());
            deps.logger.info('main', `Before quit, window exists: ${windowExists}`);

            if (windowExists) {
                const continued = await promptForAutoStartBeforeQuit(mainWindow, store);

                // Immediately hide the main window for the better closing UX.
                // For daemon mode, it doesn't matter.
                deps.logger.info('main', 'Hiding main window');
                // Check again after async/await call.
                if (isMainWindowUsable(mainWindow)) {
                    mainWindow.hide();
                }
                if (!continued) return;
            }

            const autoStartCurrentlyEnabled = isAutoStartEnabled();
            if (
                !stoppingDaemon &&
                autoStartCurrentlyEnabled &&
                (!isMacOs() || windowExists) // On Mac the window closing and app quitting are different
            ) {
                // Prevent quitting app when in daemon mode, unless the UI is already closed
                deps.logger.info('main', 'Preventing app quit in daemon mode');
                app.dock?.hide();
                if (isMainWindowUsable(mainWindow)) {
                    mainWindow.close();
                }

                return;
            }

            deps.logger.info('modules', 'Quitting all modules');
            await quitAllModules();

            // global cleanup
            deps.logger.info('modules', 'All modules quit, exiting');
            if (isMainWindowUsable(mainWindow)) {
                mainWindow.removeAllListeners();
            }
            deps.logger.exit();

            await resolveAfter(1000);

            readyToQuit = true;
            app.quit();
        });

        deps.mainWindowProxy.on('init', async mainWindow => {
            deps.logger.info('main', 'Main window initialized - calling handshake');
            const statePatch = processStatePatch();
            // load and wait for handshake message from renderer

            // Refresh if it failed to load
            mainWindow.webContents.on(
                'did-fail-load',
                (_event, errorCode, _desc, _url, isMainFrame) => {
                    // ERR_ABORTED (-3) fires when a new load cancels an in-progress one — ignore it to avoid an infinite loop.
                    // https://source.chromium.org/chromium/chromium/src/+/main:net/base/net_error_list.h
                    if (!isMainFrame || errorCode === -3) return;
                    // Delay retry to avoid a busy loop if the failure persists.
                    setTimeout(() => {
                        // Main Suite window was closed, no point in loading index.
                        if (!isMainWindowUsable(mainWindow)) return;

                        loadIndex({ mainWindow, logger: deps.logger });
                    }, 1000);
                },
            );

            const { handshake, cleanup } = handshakeAndHangDetect({
                mainWindow,
                statePatch,
                logger: deps.logger,
            });
            deps.mainWindowProxy.once('destroy', cleanup);
            const handshakeResult = await handshake;

            // handle hangDetect errors
            if (handshakeResult === 'quit') {
                deps.logger.info('hang-detect', 'Quitting app');
                // This quit skips the `before-quit` teardown, while the bridge and tor modules may
                // already have started their processes.
                await quitAllModules();
                readyToQuit = true;
                app.quit();

                return;
            }

            if (handshakeResult === 'reload') {
                deps.logger.info('hang-detect', 'Deleting cache');
                await clearAppCache().catch(err =>
                    deps.logger.error('hang-detect', `Couldn't clear cache: ${err.message}`),
                );
                restartApp(deps);
            }
        });

        // Create main window last, so all listeners are set up
        deps.mainWindowProxy.setInstance(
            createMainWindow({ winBounds, store, cspNonce, logger: deps.logger }),
        );
    };
