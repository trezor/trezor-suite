import { type AbstractApiConstructorParams, type PathInternal } from '@trezor/transport-common';

import { BluetoothApi } from './BluetoothApi';
import { type BluetoothManager } from './createBluetoothManager';

jest.mock('react-native-ble-plx', () => ({}));

const deviceId = 'private-device-id';
// The transport addresses Bluetooth devices by their id.
const path = deviceId as PathInternal;

describe(BluetoothApi.name, () => {
    it('logs operations without device ids or payloads', async () => {
        const subscription = { remove: jest.fn() };
        const manager: BluetoothManager = {
            onAdapterStatusChange: jest.fn(),
            onNearbyDevicesChange: jest.fn(),
            onDeviceConnectionStatusChange: jest.fn(() => subscription),
            onDevicePushNotification: jest.fn(() => subscription),
            onDeviceBatteryLevelChange: jest.fn(() => subscription),
            startDeviceScan: jest.fn(),
            stopDeviceScan: jest.fn(),
            forgetIdleDevices: jest.fn(),
            connectDevice: jest.fn(),
            isDeviceConnected: () => true,
            getConnectedDeviceIds: () => [deviceId],
            read: jest.fn(() => Promise.reject(new Error(deviceId))),
            cancelRead: jest.fn(),
            write: jest.fn(() => Promise.reject(new Error(deviceId))),
        };
        const logger: NonNullable<AbstractApiConstructorParams['logger']> = {
            info: jest.fn(),
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };
        const api = new BluetoothApi({ logger }, manager);
        const data = [1, 2, 3];

        jest.mocked(manager.onDeviceConnectionStatusChange).mock.calls[0]![0]({
            deviceId,
            connectionStatus: { type: 'connected' },
        });
        jest.mocked(manager.onDevicePushNotification).mock.calls[0]![0]({ deviceId, data });
        jest.mocked(manager.onDeviceBatteryLevelChange).mock.calls[0]![0]({ deviceId, data });
        await api.openDevice(path, { channel: 'battery-level', reset: false });
        await api.read(path);
        await api.write(path, Buffer.from(deviceId));
        await api.closeDevice(path, { channel: 'read' });

        const loggedArgs = JSON.stringify(
            Object.values(logger).flatMap(log => jest.mocked(log).mock.calls),
        );
        expect(jest.mocked(logger.debug)).toHaveBeenCalledWith(
            'onDeviceConnectionStatusChange',
            'connected',
        );
        expect(loggedArgs).not.toContain(deviceId);
        expect(loggedArgs).not.toContain(JSON.stringify(data));
        expect(loggedArgs).not.toContain(Buffer.from(deviceId).toString('hex'));
    });
});
