import { exec } from 'child_process';

import { type InvokeResult } from '@suite/desktop-app-api';
import { isMacOs } from '@trezor/env-utils';
import { type IpcProxyHandlerOptions, createIpcProxyHandler } from '@trezor/ipc-proxy';
import { getFreePort } from '@trezor/node-utils';
import {
    BluetoothIpc,
    type BluetoothIpcApi,
    BluetoothTransport,
} from '@trezor/transport-bluetooth';
import { createLazy, throwError } from '@trezor/utils';

import type { ModuleInit } from './module';
import { looselyTypedIpcMain } from '../ipcMain';
import { BluetoothProcess } from '../libs/processes/BluetoothProcess';

export const SERVICE_NAME = '@trezor/transport-bluetooth';

export const init: ModuleInit = ({ logger, mainThreadEmitter }) => {
    // BluetoothTransport's Logger types args as unknown[]; Suite's global logger
    // expects string[]. In practice BluetoothTransport only ever passes strings.
    const desktopLogger: ConstructorParameters<typeof BluetoothTransport>[0]['logger'] = {
        info: (...args) => logger.info(SERVICE_NAME, args as string[]),
        debug: (...args) => logger.debug(SERVICE_NAME, args as string[]),
        log: (...args) => logger.debug(SERVICE_NAME, args as string[]),
        warn: (...args) => logger.warn(SERVICE_NAME, args as string[]),
        error: (...args) => logger.error(SERVICE_NAME, args as string[]),
    };

    const createHeaders = (token: string) => ({ Authorization: `Bearer ${token}` });

    const lazyBluetooth = createLazy(
        async () => {
            const [port] = await getFreePort();
            const process = new BluetoothProcess({ port, logger });
            await process.start();

            const url = process.getUrl();
            const headers = createHeaders(process.getToken());

            const client = new BluetoothIpc({
                url,
                logger: desktopLogger,
                headers,
            });

            return { process, client, url, headers };
        },
        ({ process }) => process.stop(),
        err => logger.error(SERVICE_NAME, `Failed to stop process: ${err}`),
    );

    // A transport is created for every Connect init/updateConnectSettings, so a Connect instance never
    // receives the transport an earlier one (from a previous renderer load) already stopped.
    const createTransport = (url: string, headers: Record<string, string>): BluetoothTransport =>
        new BluetoothTransport({
            id: 'BluetoothTransport',
            url,
            logger: desktopLogger,
            headers,
            // writeWithResponse: isMacOs(),
            // writeWithDelay: isWindows(),
        });

    const getClient = () =>
        (lazyBluetooth.get() ?? throwError('BluetoothIpc api not initialized')).client;

    const proxyOptions: IpcProxyHandlerOptions<BluetoothIpcApi> = {
        onCreateInstance() {
            return {
                onRequest: async (method, params) => {
                    logger.debug(SERVICE_NAME, `call ${method}`);
                    if (method === 'init') {
                        const api = await lazyBluetooth.getOrInit();
                        const initResult = await api.client.init(...params);
                        if (initResult.success) {
                            mainThreadEmitter.emit(
                                'module/trezor-connect/set-bluetooth-transport',
                                { createTransport: () => createTransport(api.url, api.headers) },
                            );
                        }

                        return initResult;
                    }

                    const client = getClient();

                    if (method === 'dispose') {
                        lazyBluetooth.dispose();
                    }

                    // Workaround for MacOS pairing flow:
                    // Unfortunately the "searchpartyuseragent" process interferes with the pairing PIN dialog and causes it to not show up.
                    // This is related to Apple's Find My feature and happens to users with Bluetooth devices such as AirPods paired to their Mac.
                    // We previously tried using NAPI to execute pairing inside the foreground Electron app process to handle MacOS security restrictions,
                    // but it still did not work in 100% of cases. So now we simply kill the process before attempting to connect to a device.
                    // The process will be automatically restarted by MacOS if needed and doesn't seem to cause any issues with Find My functionality.
                    if (method === 'connectDevice' && isMacOs()) {
                        try {
                            const devices = await client.enumerateDevices();
                            const isPaired = devices.find(d => d.id === params[0])?.paired;
                            if (!isPaired) {
                                await new Promise<InvokeResult>(resolve => {
                                    exec('pkill searchpartyuseragent', {}, error => {
                                        if (error) {
                                            resolve({ success: false, error: error.toString() });
                                        } else {
                                            resolve({ success: true });
                                        }
                                    });
                                });
                            }
                        } catch (error) {
                            logger.warn(SERVICE_NAME, `macos pairing workaround failed: ${error}`);
                        }
                    }

                    return (client[method] as any)(...params);
                },
                onRequestError: (method, error) => {
                    logger.error(SERVICE_NAME, `onRequestError: ${method}: ${error}`);

                    return {
                        success: false,
                        error: { message: String(error), code: 'unknown' },
                    };
                },
                onAddListener: (eventName, listener) => {
                    logger.debug(SERVICE_NAME, `add listener ${eventName}`);

                    return getClient().on(eventName, listener);
                },
                onRemoveListener: (eventName: any) => {
                    logger.debug(SERVICE_NAME, `remove listener ${eventName}`);

                    return getClient().removeAllListeners(eventName);
                },
            };
        },
    };

    const unregisterProxy = createIpcProxyHandler(looselyTypedIpcMain, 'Bluetooth', proxyOptions);
    const onLoad = () => {};

    const onQuit = async () => {
        logger.info(SERVICE_NAME, 'Stopping (app quit)');
        unregisterProxy();
        await lazyBluetooth.dispose();
    };

    return { onLoad, onQuit };
};
