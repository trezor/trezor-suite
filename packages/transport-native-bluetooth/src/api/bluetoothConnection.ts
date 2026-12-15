import {
    BleError,
    BleErrorCode,
    type BleManager,
    type Characteristic,
    type ConnectionOptions,
    type Device,
    type DeviceId,
} from 'react-native-ble-plx';

import { BatteryService, TrezorService } from './constants';

export const findAndConnectDevice = async (
    manager: Pick<BleManager, 'devices' | 'connectedDevices' | 'connectToDevice'>,
    deviceId: DeviceId,
    timeoutMs: number,
): Promise<Device> => {
    const [knownDevice] = await manager.devices([deviceId]);
    // A system connection may belong to another app.
    const device =
        knownDevice ??
        (await manager.connectedDevices([TrezorService.uuid])).find(
            connected => connected.id === deviceId,
        );

    if (device && (await device.isConnected())) return device;

    const connect = (options?: ConnectionOptions) =>
        device ? device.connect(options) : manager.connectToDevice(deviceId, options);

    try {
        return await connect({ requestMTU: 247, timeout: timeoutMs });
    } catch (error) {
        if (error instanceof BleError && error.errorCode === BleErrorCode.DeviceMTUChangeFailed) {
            return connect();
        }

        throw error;
    }
};

const requireCharacteristic = (characteristics: Characteristic[], uuid: string) => {
    const characteristic = characteristics.find(item => item.uuid === uuid);
    if (!characteristic) {
        throw new Error(`Required Bluetooth characteristic ${uuid} not found.`);
    }

    return characteristic;
};

export const discoverCharacteristics = async (device: Device) => {
    await device.discoverAllServicesAndCharacteristics();
    const trezor = await device.characteristicsForService(TrezorService.uuid);
    const battery = await device.characteristicsForService(BatteryService.uuid);
    const { writeUuid, notifyUuid, pushUuid } = TrezorService.characteristics;

    return {
        write: requireCharacteristic(trezor, writeUuid),
        notify: requireCharacteristic(trezor, notifyUuid),
        push: requireCharacteristic(trezor, pushUuid),
        battery: requireCharacteristic(battery, BatteryService.characteristics.batteryLevelUuid),
    };
};

export const verifyConnection = async (write: Characteristic, onPairing: () => void) => {
    // A delayed write response usually means the system is waiting for pairing confirmation.
    const timeoutId = setTimeout(onPairing, 500);
    try {
        await write.writeWithResponse(Buffer.from('Proof of connection').toString('base64'));
    } finally {
        clearTimeout(timeoutId);
    }
};

export const monitorCharacteristic = (
    characteristic: Characteristic,
    onValue: (value: string) => void,
    // Also reports a monitor that failed to register, which ble-plx only reports here.
    onError: (error: BleError) => void,
) =>
    characteristic.monitor((error, update) => {
        if (error) {
            onError(error);
        } else if (update?.value) {
            onValue(update.value);
        }
    });
