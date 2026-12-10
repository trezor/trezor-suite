import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useSelector } from 'react-redux';

import { type BleError, BleErrorCode, bluetoothManager } from '@trezor/transport-native-bluetooth';

import { selectKnownBluetoothDeviceIds } from '../selectors';
import { useBluetoothAlerts } from './useBluetoothAlerts';

export const useBluetoothScanner = () => {
    const { showLocationServicesDisabledAlert } = useBluetoothAlerts();

    const knownDeviceIds = useSelector(selectKnownBluetoothDeviceIds);

    const errorHandler = useCallback(
        (error: BleError) => {
            if (error.errorCode === BleErrorCode.LocationServicesDisabled) {
                showLocationServicesDisabledAlert();
            }
        },
        [showLocationServicesDisabledAlert],
    );

    const startDeviceScan = useCallback(() => {
        const deviceScanParams = { knownDeviceIds, errorHandler };
        bluetoothManager.startDeviceScan(deviceScanParams);

        const subscription = AppState.addEventListener('change', nextAppState => {
            if (nextAppState === 'active') {
                bluetoothManager.startDeviceScan(deviceScanParams);
            } else {
                bluetoothManager.stopDeviceScan();
            }
        });

        return () => {
            subscription.remove();
            bluetoothManager.stopDeviceScan();
        };
    }, [knownDeviceIds, errorHandler]);

    return { startDeviceScan };
};
