import { type DeviceId } from 'react-native-ble-plx';

export type DeviceConnectionStatus =
    | { type: 'disconnected' }
    | { type: 'pairing' }
    | { type: 'paired' }
    | { type: 'connecting' }
    | { type: 'connected' }
    | { type: 'pairing-canceled' }
    | { type: 'pairing-error'; error: string }
    | { type: 'connection-error'; error: string };

export type DeviceConnectionStatusChangeEvent = {
    deviceId: DeviceId;
    connectionStatus: DeviceConnectionStatus;
};

export type DevicePushNotificationEvent = {
    deviceId: DeviceId;
    data: number[];
};

export type DeviceBatteryLevelChangeEvent = {
    deviceId: DeviceId;
    data: number[];
};

export interface BluetoothDevice {
    id: DeviceId;
    name: string;
    manufacturerData: number[];
    lastUpdatedTimestamp: number;
    connectionStatus: DeviceConnectionStatus;
}

export type IsKnownDevice = (id: DeviceId) => boolean;
