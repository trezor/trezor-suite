import { BleErrorCode, BleManager } from 'react-native-ble-plx';

import { BluetoothManager } from './bluetoothManager';
import { BatteryService, TrezorService } from './constants';

jest.mock('react-native-ble-plx', () => ({
    BleManager: jest.fn(),
    BleError: Error,
    BleErrorCode: { DeviceMTUChangeFailed: 402, LocationServicesDisabled: 601 },
    LogLevel: { Verbose: 'Verbose' },
}));

const setup = () => {
    const native = {
        setLogLevel: jest.fn(),
        devices: jest.fn().mockResolvedValue([]),
        connectedDevices: jest.fn().mockResolvedValue([]),
        connectToDevice: jest.fn(),
        stopDeviceScan: jest.fn().mockResolvedValue(undefined),
        startDeviceScan: jest.fn().mockResolvedValue(undefined),
    };
    const bleManager = Object.assign(new BleManager(), native);
    jest.mocked(BleManager).mockImplementationOnce(() => bleManager);
    const manager = new BluetoothManager();
    const statuses: string[] = [];
    manager.onDeviceConnectionStatusChange(({ connectionStatus }) => {
        statuses.push(connectionStatus.type);
    });

    return { manager, native, statuses };
};

describe(BluetoothManager.name, () => {
    it('serializes native teardown and restart even after a failed start', async () => {
        const { manager, native } = setup();
        const onError = jest.fn();
        const params = { isKnownDevice: () => false, onError };
        const operations: string[] = [];
        native.stopDeviceScan.mockImplementation(async () => {
            operations.push('stopping');
            await Promise.resolve();
            operations.push('stopped');
        });
        native.startDeviceScan
            .mockImplementationOnce(() => {
                operations.push('failed');

                return Promise.reject(new Error('Scan failed'));
            })
            .mockImplementation(() => {
                operations.push('started');

                return Promise.resolve();
            });

        await Promise.all([
            manager.startDeviceScan(params),
            manager.stopDeviceScan(),
            manager.startDeviceScan(params),
        ]);
        expect(operations).toEqual([
            'stopping',
            'stopped',
            'failed',
            'stopping',
            'stopped',
            'stopping',
            'stopped',
            'started',
        ]);
        expect(onError).toHaveBeenCalledWith('scan-failed');
        await manager.stopDeviceScan();
    });

    it('retries once without MTU negotiation and reports a failed retry', async () => {
        const { manager, native, statuses } = setup();
        native.connectToDevice
            .mockRejectedValueOnce(
                Object.assign(new Error(), {
                    errorCode: BleErrorCode.DeviceMTUChangeFailed,
                }),
            )
            .mockRejectedValueOnce(new Error('Failed'));

        await manager.connectDevice({ deviceId: 'nearby' });
        expect(native.connectToDevice.mock.calls).toEqual([
            ['nearby', { requestMTU: 247, timeout: 5000 }],
            ['nearby', undefined],
        ]);
        expect(statuses).toEqual(['connecting', 'connection-error']);
    });

    it('cancels the host connection and emits one terminal event when pairing is rejected', async () => {
        const { manager, native, statuses } = setup();
        const cancelConnection = jest.fn().mockResolvedValue(undefined);
        const { writeUuid, notifyUuid, pushUuid } = TrezorService.characteristics;
        native.connectToDevice.mockResolvedValue({
            id: 'nearby',
            discoverAllServicesAndCharacteristics: () => Promise.resolve(),
            characteristicsForService: jest
                .fn()
                .mockResolvedValueOnce([
                    {
                        uuid: writeUuid,
                        writeWithResponse: () => Promise.reject(new Error('Rejected')),
                    },
                    { uuid: notifyUuid },
                    { uuid: pushUuid },
                ])
                .mockResolvedValueOnce([{ uuid: BatteryService.characteristics.batteryLevelUuid }]),
            cancelConnection,
        });

        await manager.connectDevice({ deviceId: 'nearby' });
        expect(cancelConnection).toHaveBeenCalledTimes(1);
        expect(statuses).toEqual(['connecting', 'pairing-canceled']);
        expect(manager.getConnectedDeviceIds()).toEqual([]);
    });

    it('distinguishes a removed pairing from failure to discover characteristics', async () => {
        const { manager, native, statuses } = setup();
        native.devices.mockRejectedValueOnce(Object.assign(new Error(), { iosErrorCode: 14 }));
        await manager.connectDevice({ deviceId: 'known' });
        expect(statuses).toEqual(['connecting', 'pairing-error']);

        native.devices.mockResolvedValueOnce([
            {
                isConnected: () => Promise.resolve(true),
                discoverAllServicesAndCharacteristics: () =>
                    Promise.reject(new Error('Unavailable')),
            },
        ]);
        await manager.connectDevice({ deviceId: 'known' });
        expect(statuses.slice(-2)).toEqual(['connecting', 'connection-error']);
    });
});
