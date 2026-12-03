import { type Device } from 'react-native-ble-plx';

import { TrezorService } from './constants';
import { type BluetoothDevice, type DeviceId } from './types';

export const isRelevantScannedDevice = (
    { id, serviceUUIDs, localName }: Device,
    knownDeviceIds: DeviceId[],
): boolean => {
    // Trezor devices with old firmware or new firmware in pairing mode, i.e. equivalent to passing
    // [TrezorService.uuid] as service UUIDs to startDeviceScan. First scan updates with the new
    // firmware have no localName.
    const isTrezorDeviceWithName =
        !!serviceUUIDs && serviceUUIDs.includes(TrezorService.uuid) && localName !== null;
    // Trezor devices with new firmware in non-pairing mode don't have names.
    const isKnownDeviceWithoutName = knownDeviceIds.includes(id) && localName === null;

    return isTrezorDeviceWithName || isKnownDeviceWithoutName;
};

export const base64ToByteArray = (value: string) => Array.from(Buffer.from(value, 'base64'));

export const toBluetoothDevice = (device: Device): BluetoothDevice => ({
    id: device.id,
    name: device.localName ?? device.name ?? 'Unknown',
    // @suite-common utils expect the Bluetooth company identifier (first two bytes) to be trimmed
    manufacturerData: base64ToByteArray(device.manufacturerData ?? '').slice(2),
    lastUpdatedTimestamp: Date.now(),
    connectionStatus: { type: 'disconnected' },
});
