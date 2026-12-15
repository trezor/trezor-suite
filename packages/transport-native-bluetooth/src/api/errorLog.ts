import { BleError } from 'react-native-ble-plx';

export const errorLog = (message: string, error?: unknown) => {
    // Native error messages can include device identifiers.
    if (error instanceof BleError && typeof error.errorCode === 'number') {
        console.error('BluetoothManager', message, error.errorCode);
    } else {
        console.error('BluetoothManager', message);
    }
};
