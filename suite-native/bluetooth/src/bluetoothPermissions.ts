import { Platform } from 'react-native';
import {
    PERMISSIONS,
    check,
    checkMultiple,
    request,
    requestMultiple,
} from 'react-native-permissions';

import Constants from 'expo-constants';

import { type BluetoothPermissionStatus } from './types';

type PermissionMethod = typeof check;

const queryAndroidPermission = async (
    permissionMethod: PermissionMethod,
): Promise<BluetoothPermissionStatus> => {
    if ((Constants.systemVersion ?? 0) >= 12) {
        const permissionMethodMultiple =
            permissionMethod === check ? checkMultiple : requestMultiple;
        const statuses = await permissionMethodMultiple([
            PERMISSIONS.ANDROID.BLUETOOTH_SCAN,
            PERMISSIONS.ANDROID.BLUETOOTH_CONNECT,
        ]);

        const scanStatus = statuses[PERMISSIONS.ANDROID.BLUETOOTH_SCAN];
        const connectStatus = statuses[PERMISSIONS.ANDROID.BLUETOOTH_CONNECT];

        return scanStatus === connectStatus ? scanStatus : 'denied';
    }

    return permissionMethod(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
};

export const queryBluetoothPermission = (
    mode: 'check' | 'request',
): Promise<BluetoothPermissionStatus> => {
    const method = mode === 'check' ? check : request;

    if (Platform.OS === 'ios') return method(PERMISSIONS.IOS.BLUETOOTH);
    if (Platform.OS === 'android') return queryAndroidPermission(method);

    return Promise.resolve('unavailable');
};
