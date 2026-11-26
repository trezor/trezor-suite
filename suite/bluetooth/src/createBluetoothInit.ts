import type { Dispatch } from '@reduxjs/toolkit';

import { bluetoothActions } from '@suite-common/bluetooth';
import { bluetoothIpc } from '@trezor/transport-bluetooth';

import { type DesktopBluetoothDevice } from './DesktopBluetoothDevice';
import { type BluetoothInitStatus, setBluetoothInitStatus } from './desktopBluetoothReducer';

type BluetoothInitDeps = {
    getInitStatus: () => BluetoothInitStatus;
    getKnownDevices: () => DesktopBluetoothDevice[];
    dispatch: Dispatch;
    setupBluetoothListeners: () => void;
    setupBluetoothAutoReconnect: () => Promise<void>;
};

// Resolves even when the start fails (the `initStatus` carries the outcome and consumers retry), so
// callers never need a rejection handler.
type BluetoothInit = () => Promise<void>;

export const createBluetoothInit = (deps: BluetoothInitDeps): BluetoothInit => {
    let initPromise: Promise<void> | undefined;

    const run = async (): Promise<boolean> => {
        deps.dispatch(setBluetoothInitStatus('initializing'));

        const knownDevices = deps
            .getKnownDevices()
            .map(device => ({ id: device.id, macAddress: device.macAddress }));
        const result = await bluetoothIpc.init({
            knownDevices,
        });

        if (!result.success) {
            return false;
        }

        // NOTE: getInfo when adapter is disabled adapter may return different result in adapter_info field
        const apiInfo = await bluetoothIpc.getInfo();
        if (apiInfo.success) {
            deps.dispatch(
                bluetoothActions.adapterEventAction({
                    status: apiInfo.payload.state,
                }),
            );
        }

        // setup bluetoothIpc event listeners
        deps.setupBluetoothListeners();

        // NOTE: do not await setupAutoReconnect to avoid blocking the initialization process
        void deps.setupBluetoothAutoReconnect();

        return true;
    };

    return () => {
        // Only a successful start is latched, in the same status the consumers gate on.
        if (deps.getInitStatus() === 'ready') {
            return Promise.resolve();
        }

        // A failed start must leave the helper startable: a later call retries it instead of leaving
        // bluetooth dead for the rest of the session.
        initPromise ??= (async () => {
            let inited = false;

            try {
                try {
                    inited = await run();
                } catch (err) {
                    console.error('Bluetooth module initialization failed', err);
                }

                // No toast: the `failed` state is what the connect modal renders, with the reason and a
                // retry, so a second untranslated surface would only duplicate it.
                deps.dispatch(setBluetoothInitStatus(inited ? 'ready' : 'failed'));
            } finally {
                initPromise = undefined;
            }
        })();

        return initPromise;
    };
};
