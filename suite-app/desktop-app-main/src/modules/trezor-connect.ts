import { promises as fs } from 'fs';

import { isDevEnv } from '@suite-common/suite-utils';
import TrezorConnect, {
    type ConnectSettings,
    type ConnectSettingsTransport,
    type LocalFirmwares,
    UI_EVENTS,
    UI_RESPONSE,
} from '@trezor/connect';
import { ERRORS, initLog } from '@trezor/connect-common';
import { type IpcProxyHandlerOptions, createIpcProxyHandler } from '@trezor/ipc-proxy';
import { NodeUsbTransport, UdpTransport } from '@trezor/transport';
import { BridgeTransport } from '@trezor/transport-common';

import { bluetoothModuleState } from './bluetooth';
import { getStoredFirmwares } from './firmware';
import type { ModuleInit, ModuleInitBackground } from './module';
import { looselyTypedIpcMain } from '../ipcMain';
import { APP_NAME } from '../libs/constants';
import { getComputerName } from '../libs/info';
import {
    createLocalWardd,
    fillLocalWarddConnection,
    getProcessLocalWarddParams,
} from '../libs/local-wardd';
import { getSwitchValue } from '../libs/process-switches';
import { createWardStorageRelay } from '../libs/ward-storage-relay';
import { createWarddHost, getWarddDevKnobs } from '../libs/wardd-host';

export const SERVICE_NAME = '@trezor/connect';

// `id` becomes the Bridge session owner shown to the user; it mirrors the desktop
// manifest's `appName` (see packages/suite/src/support/services.ts).
const TRANSPORT_ID = 'Trezor Suite desktop';
type CreateLogger = NonNullable<ConnectSettings['createLogger']>;
type UsbImplementation = 'legacy' | 'nusb';

const createTransportParams = (createLogger: ConnectSettings['createLogger']) => ({
    id: TRANSPORT_ID,
    logger: createLogger?.('@trezor/transport'),
});

export const transportFactory = (
    t: unknown,
    createLogger?: CreateLogger,
    usbImplementation?: UsbImplementation,
): ConnectSettingsTransport | undefined => {
    if (typeof t !== 'string') return t as ConnectSettingsTransport;
    switch (t) {
        case 'BridgeTransport':
            return new BridgeTransport(createTransportParams(createLogger));
        case 'NodeUsbTransport':
            // Direct-USB transport for connect running in this (main) process. Built with the
            // persisted usb implementation so the legacy escape hatch also governs the non-bridge USB
            // path. Startup-safe: nodeusb.ts loads only the selected native addon, on first use, and
            // the desktop-main webpack build keeps that import lazy (externalsType 'node-commonjs').
            return new NodeUsbTransport({
                ...createTransportParams(createLogger),
                usbImplementation,
            });
        case 'UdpTransport':
            return new UdpTransport(createTransportParams(createLogger));
        default:
            return undefined;
    }
};

// override TrezorConnect.init and TrezorConnect.updateConnectSettings params:
// 1) translate legacy string transports to DI references (see above)
// 2) add BluetoothTransport if the bluetooth module is enabled
export const getTransportsParam = (
    rawTransports?: ConnectSettings['transports'],
    createLogger?: CreateLogger,
    usbImplementation?: UsbImplementation,
): ConnectSettings['transports'] => {
    // Demo only: the emulator on P2C_DEMO_EMULATOR_PORT, straight over UDP. A Bridge here would be
    // whichever Suite started one first, with that Suite's emulator behind it.
    if (process.env.P2C_DEMO_EMULATOR_PORT) {
        return [new UdpTransport(createTransportParams(createLogger))];
    }

    const transports = rawTransports
        ?.map(transport => transportFactory(transport, createLogger, usbImplementation))
        .filter((transport): transport is ConnectSettingsTransport => transport !== undefined);
    const bluetooth = bluetoothModuleState.getTransport();

    // An explicit non-empty selection (e.g. from the debug transport picker) is honored as-is.
    if (transports && transports.length > 0) {
        return bluetooth ? [...transports, bluetooth] : transports;
    }

    if (bluetooth) {
        // No explicit transports: restore the Bridge default explicitly so we don't end up with a
        // Bluetooth-only list (direct USB is not added to the Bluetooth fallback - unchanged).
        return [bluetooth, new BridgeTransport(createTransportParams(createLogger))];
    }

    // No explicit transports and no Bluetooth: supply connect's [Bridge, NodeUsbTransport] default
    // ourselves instead of letting connect-core fall back to its hardwired NodeUsbTransport(nusb), so
    // the direct-USB transport honors the persisted usbImplementation even without a picker selection
    // (the legacy escape hatch works by default).
    return [
        new BridgeTransport(createTransportParams(createLogger)),
        new NodeUsbTransport({ ...createTransportParams(createLogger), usbImplementation }),
    ];
};

export const initBackground: ModuleInitBackground = ({
    store,
    powerSaveBlocker,
    logger,
    mainWindowProxy,
    mainThreadEmitter,
}) => {
    let createLogger: ConnectSettings['createLogger'];

    // Mirror the bridge's clamp (see modules/bridge.ts): an unknown/undefined persisted value falls
    // back to the legacy (usb 2.x) default so a broken nusb binary never gates device access.
    const getUsbImplementation = (): UsbImplementation =>
        store.getBridgeSettings().usbImplementation === 'nusb' ? 'nusb' : 'legacy';

    logger.info(SERVICE_NAME, `Starting service`);

    const localWarddParams = getProcessLocalWarddParams();
    // In every mode, so that the page's ready always has a handler.
    const wardStorageRelay = createWardStorageRelay({ mainWindowProxy, logger });
    const warddHost = createWarddHost({
        wardStorageRelay,
        hostedPaths: localWarddParams.hostedPaths,
        devKnobs: getWarddDevKnobs({
            env: {
                SUITE_WARDD_WM: process.env.SUITE_WARDD_WM,
                SUITE_WARDD_LOG: process.env.SUITE_WARDD_LOG,
            },
            isDevEnv,
        }),
        mainThreadEmitter,
        logger,
        removeFile: file => fs.unlink(file),
        lstat: file => fs.lstat(file),
        platform: process.platform,
    });
    const localWardd = createLocalWardd({
        ...localWarddParams,
        ensureHostedWardd: warddHost.ensureStarted,
    });

    // wardd keeps its stores in the renderer, so it runs only while the main window's renderer
    // does. A reload keeps it running: the new page answers the stores it does not know, and
    // wardd opens them again.
    mainWindowProxy.on('init', mainWindow => {
        mainWindow.on('closed', () => warddHost.stop('window-closed'));
        mainWindow.webContents.on('render-process-gone', () =>
            warddHost.stop('render-process-gone'),
        );
        mainWindow.webContents.on('destroyed', () => warddHost.stop('destroyed'));
    });

    const ipcProxyOptions: IpcProxyHandlerOptions<typeof TrezorConnect> = {
        onCreateInstance: () => ({
            onRequest: async (...proxyArgs) => {
                logger.debug(SERVICE_NAME, `call ${proxyArgs[0]}`);

                const unwrap = (...args: typeof proxyArgs): typeof proxyArgs => {
                    // Unwrap 'call' method params, otherwise noop
                    if (args[0] === 'call') {
                        const { method, ...p } = args[1][0];

                        return [method, [p]] as typeof proxyArgs;
                    } else {
                        return args;
                    }
                };

                const [method, params] = unwrap(...proxyArgs);

                if (method === 'init') {
                    logger.info(SERVICE_NAME, `Retrieving stored firmwares`);
                    const [settings] = params;
                    const localFirmwares = await getStoredFirmwares(logger);
                    if (settings.thp) {
                        // upgrade THP hostName with codesign (dev/local) suffix
                        settings.thp.appName = APP_NAME;
                        settings.thp.hostName = getComputerName();
                    }
                    if (localFirmwares.success) {
                        settings.localFirmwares = localFirmwares.payload;
                    }
                    // Core runs in this (main) process; the renderer cannot send a logger factory
                    // across IPC, so build it here from the serializable `debug` enabled hint.
                    // TODO(logger-unification): build from a unified app-wide logger instead of initLog.
                    settings.debug = settings.debug || getSwitchValue('log-level') === 'debug';
                    createLogger = (prefix: string) => initLog(prefix, !!settings.debug);
                    settings.createLogger = createLogger;
                    settings.transports = getTransportsParam(
                        settings.transports,
                        createLogger,
                        getUsbImplementation(),
                    );

                    return TrezorConnect.init(settings);
                }

                if (method === 'firmwareUpdate') {
                    const releasePowerSaveBlocker = powerSaveBlocker.blockPowerSave();
                    try {
                        return await TrezorConnect.firmwareUpdate(params[0]);
                    } finally {
                        releasePowerSaveBlocker();
                    }
                }

                // Only rewrite transports when the caller actually sent some. An enabledNetworks-only
                // update (coin toggle / Cardano grant) carries no transports; injecting the bluetooth
                // fallback here would make `newTransports` defined in Core and trigger a needless
                // SET_TRANSPORTS → resetTransports → deviceList.init on every such update.
                if (method === 'updateConnectSettings' && params[0].transports !== undefined) {
                    params[0].transports = getTransportsParam(
                        params[0].transports,
                        createLogger,
                        getUsbImplementation(),
                    );
                }

                // The renderer sends Suite's own calls and the popup flow's host-app calls alike as
                // 'call'. The popup flow drops `wardd` from host apps' signing calls and refuses the
                // other WARD methods after their info, so only Suite's own calls get the token.
                const filled = await fillLocalWarddConnection({
                    localWardd,
                    method,
                    param: params[0],
                });
                if (!filled.success) {
                    logger.warn(SERVICE_NAME, `${method}: ${filled.error}`);
                }

                return (TrezorConnect[method] as any)(...params);
            },
            onRequestError: (method, error) => {
                // init is the only method which actually throws an runtime error
                if (method === 'init') {
                    return;
                }
                logger.error(SERVICE_NAME, `onRequestError: ${method}: ${error}`);

                return { success: false, error: ERRORS.serializeError(error) };
            },
            onAddListener: (eventName, listener) => {
                logger.debug(SERVICE_NAME, `Add event listener ${eventName}`);

                return TrezorConnect.on(eventName, listener);
            },
            onRemoveListener: eventName => {
                logger.debug(SERVICE_NAME, `Remove event listener ${eventName}`);

                return TrezorConnect.removeAllListeners(eventName);
            },
        }),
    };

    const unregisterProxy = createIpcProxyHandler(
        looselyTypedIpcMain,
        'TrezorConnect',
        ipcProxyOptions,
    );

    const onLoad = () => {
        // TODO: doing nothing for now.
    };

    const onQuit = async () => {
        unregisterProxy();
        TrezorConnect.dispose();
        await warddHost.stop('quit');
    };

    return { onQuit, onLoad };
};

export const init: ModuleInit = ({ mainThreadEmitter }) => {
    mainThreadEmitter.on('module/firmware/list', (event: LocalFirmwares) => {
        TrezorConnect.uiResponse({
            type: UI_RESPONSE.RECEIVE_FIRMWARE,
            payload: event,
        });
    });

    const onLoad = () => {
        // reset previous instance, possible left over after renderer refresh (F5)
        TrezorConnect.dispose();

        // Subscribe to events afer dispose since `dispose` unsubscribes all of them.

        // TODO: This `DEVICE_EVENT` is currently not used, but it might be used to display events on tray.
        // TrezorConnect.on(DEVICE_EVENT, event => {
        //     mainThreadEmitter.emit('module/trezor-connect/device-event', event);
        // });

        TrezorConnect.on(UI_EVENTS.FIRMWARE_DOWNLOADED, event => {
            mainThreadEmitter.emit('module/trezor-connect/firmware-store', event);
        });
    };

    return { onLoad };
};
