import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useSelector } from 'react-redux';

import { type BleError, bluetoothManager } from '@trezor/transport-native-bluetooth';

import { selectKnownBluetoothDeviceIds } from '../selectors';

export const useBluetoothScanner = () => {
    const knownDeviceIds = useSelector(selectKnownBluetoothDeviceIds);

    const startDeviceScan = useCallback(
        (errorHandler?: (error: BleError) => void) => {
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
        },
        [knownDeviceIds],
    );

    return { startDeviceScan };
};
