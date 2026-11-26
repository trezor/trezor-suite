import { type Dispatch } from '@reduxjs/toolkit';

import { bluetoothActions } from '@suite-common/bluetooth';
import { type BluetoothIpcApi, type IpcResponse } from '@trezor/transport-bluetooth';

import { type BluetoothInitStatus } from './desktopBluetoothReducer';

export type BluetoothStartScanDeps = {
    dispatch: Dispatch;
    bluetoothIpc: Pick<BluetoothIpcApi, 'startScan'>;
    getInitStatus: () => BluetoothInitStatus;
};

export type BluetoothStartScan = () => Promise<IpcResponse>;

export const createBluetoothStartScan =
    (deps: BluetoothStartScanDeps): BluetoothStartScan =>
    () => {
        // The helper has no client before init finishes; don't show a scan that cannot find
        // anything. The UI starts the scan again once `initStatus` becomes 'ready'.
        if (deps.getInitStatus() !== 'ready') {
            return Promise.resolve({
                success: false,
                error: { message: 'Bluetooth helper is not initialized', code: 'unknown' },
            });
        }

        deps.dispatch(bluetoothActions.scanStatusAction({ status: 'running' }));

        // This can fail, but if there is an error, we already got it from `adapter-event`
        // and the user is informed about it (bluetooth turned-off, ...)
        return deps.bluetoothIpc.startScan('ui');
    };
