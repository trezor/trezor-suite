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
    // An idle device that has not advertised since its scan stopped, e.g. in the background. It
    // stays visible, but it must not be connected to automatically until it advertises again.
    isStale?: boolean;
}

export type IsKnownDevice = (id: DeviceId) => boolean;
