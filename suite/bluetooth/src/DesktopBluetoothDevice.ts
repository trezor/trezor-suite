import { type BluetoothManufacturerData, parseManufacturerData } from '@suite-common/bluetooth';
import { type BluetoothDeviceId, asBluetoothDeviceId } from '@trezor/connect';
import { type BluetoothDevice } from '@trezor/transport-bluetooth';

// ignore 'connected' as it is abstraction of connectionStatus
// dataTimestamp and advertisingSinceTimestamp are inputs of the stale data policy in the main process,
// they are resolved before the list reaches the renderer
export type DesktopBluetoothDevice = Omit<
    BluetoothDevice,
    'data' | 'id' | 'connected' | 'dataTimestamp' | 'advertisingSinceTimestamp'
> & {
    manufacturerData: BluetoothManufacturerData;
    id: BluetoothDeviceId;
    deviceId?: string; // Trezor device id (not known for unacquired devices)
};

export const fromBluetoothDevice = (device: BluetoothDevice): DesktopBluetoothDevice => ({
    id: asBluetoothDeviceId(device.id),
    name: device.name,
    macAddress: device.macAddress,
    manufacturerData: parseManufacturerData(device.data),
    connectionStatus: device.connectionStatus,
    lastUpdatedTimestamp: device.lastUpdatedTimestamp,
    paired: device.paired,
    rssi: device.rssi,
});
