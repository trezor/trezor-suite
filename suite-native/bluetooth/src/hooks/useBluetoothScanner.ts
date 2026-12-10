import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useStore } from 'react-redux';

import {
    type BleError,
    BleErrorCode,
    type DeviceId,
    bluetoothManager,
} from '@trezor/transport-native-bluetooth';

import { type NativeBluetoothRootState } from '../bluetoothSlice';
import { selectIsBluetoothManagerActive, selectIsKnownBluetoothDeviceById } from '../selectors';
import { useBluetoothAlerts } from './useBluetoothAlerts';

export const useBluetoothScanner = () => {
    const { showLocationServicesDisabledAlert } = useBluetoothAlerts();

    // Using store ensures that scanning is not restarted when the state changes.
    const store = useStore<NativeBluetoothRootState>();

    const isKnownDevice = useCallback(
        (id: DeviceId) => selectIsKnownBluetoothDeviceById(store.getState(), id),
        [store],
    );

    const errorHandler = useCallback(
        (error: BleError) => {
            const isManagerActive = selectIsBluetoothManagerActive(store.getState());
            if (isManagerActive && error.errorCode === BleErrorCode.LocationServicesDisabled) {
                showLocationServicesDisabledAlert();
            }
        },
        [store, showLocationServicesDisabledAlert],
    );

    const startDeviceScan = useCallback(() => {
        const deviceScanParams = { isKnownDevice, errorHandler };
        bluetoothManager.startDeviceScan(deviceScanParams);

        const subscription = AppState.addEventListener('change', nextAppState => {
            // Ensure the previous scan listener is removed in case we need to restart scanning.
            bluetoothManager.stopDeviceScan();
            if (nextAppState === 'active') {
                bluetoothManager.startDeviceScan(deviceScanParams);
            }
        });

        return () => {
            subscription.remove();
            bluetoothManager.stopDeviceScan();
        };
    }, [isKnownDevice, errorHandler]);

    return { startDeviceScan };
};
