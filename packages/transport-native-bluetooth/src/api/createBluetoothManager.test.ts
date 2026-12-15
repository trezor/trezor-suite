import { BleErrorCode } from 'react-native-ble-plx';

import { BatteryService, TrezorService } from './constants';
import { type BluetoothManagerDeps, createBluetoothManager } from './createBluetoothManager';

jest.mock('react-native-ble-plx', () => ({
    BleError: Error,
    BleErrorCode: {
        OperationCancelled: 2,
        DeviceDisconnected: 201,
        DeviceMTUChangeFailed: 402,
        LocationServicesDisabled: 601,
    },
}));

const nativeDetail = 'private-device-detail';

const expectRedactedLog = () => {
    const { calls } = jest.mocked(console.error).mock;
    expect(calls).toHaveLength(1);
    expect(calls.flat().join(' ')).not.toContain(nativeDetail);
    expect(JSON.stringify(calls)).not.toContain(nativeDetail);
};

const setup = () => {
    const native = {
        onStateChange: jest.fn((_listener: (state: string) => void) => ({ remove: jest.fn() })),
        onDeviceDisconnected: jest.fn().mockImplementation(() => ({ remove: jest.fn() })),
        devices: jest.fn().mockResolvedValue([]),
        connectedDevices: jest.fn().mockResolvedValue([]),
        connectToDevice: jest.fn(),
        stopDeviceScan: jest.fn().mockResolvedValue(undefined),
        startDeviceScan: jest.fn().mockResolvedValue(undefined),
    };
    const createBleManager = jest.fn(() => native);
    const deps: BluetoothManagerDeps = { createBleManager };
    const manager = createBluetoothManager(deps);
    const statuses: string[] = [];
    manager.onDeviceConnectionStatusChange(({ connectionStatus }) => {
        statuses.push(connectionStatus.type);
    });

    return { manager, native, createBleManager, statuses };
};

const createDevice = () => {
    const { writeUuid, notifyUuid, pushUuid } = TrezorService.characteristics;
    const writeWithResponse = jest.fn().mockResolvedValue(undefined);
    const writeWithoutResponse = jest.fn().mockResolvedValue(undefined);
    const monitorSubscription = { remove: jest.fn() };
    const createMonitor = () =>
        jest.fn(
            (_listener: (error: Error | null, update: { value: string } | null) => void) =>
                monitorSubscription,
        );
    const monitor = createMonitor();
    const pushMonitor = createMonitor();
    const batteryMonitor = createMonitor();
    const trezor = [
        { uuid: writeUuid, writeWithResponse, writeWithoutResponse },
        { uuid: notifyUuid, monitor },
        { uuid: pushUuid, monitor: pushMonitor },
    ];
    const battery = [
        { uuid: BatteryService.characteristics.batteryLevelUuid, monitor: batteryMonitor },
    ];
    const device = {
        id: 'nearby',
        localName: 'Test',
        serviceUUIDs: [TrezorService.uuid],
        cancelConnection: jest.fn().mockResolvedValue(undefined),
        discoverAllServicesAndCharacteristics: () => Promise.resolve(),
        characteristicsForService: (service: string) =>
            Promise.resolve(service === TrezorService.uuid ? trezor : battery),
    };

    return {
        device,
        monitor,
        pushMonitor,
        batteryMonitor,
        monitorSubscription,
        writeWithResponse,
        writeWithoutResponse,
    };
};

describe(createBluetoothManager.name, () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it('creates the native manager lazily and shares it between adapter and scan operations', async () => {
        const { manager, native, createBleManager } = setup();
        const listener = manager.onNearbyDevicesChange(jest.fn());
        expect(createBleManager).not.toHaveBeenCalled();

        const adapter = manager.onAdapterStatusChange(jest.fn());
        expect(createBleManager).toHaveBeenCalledTimes(1);
        expect(native.onStateChange).toHaveBeenCalledWith(expect.any(Function), true);
        await manager.startDeviceScan({ isKnownDevice: () => false, onError: jest.fn() });
        await manager.stopDeviceScan();
        expect(createBleManager).toHaveBeenCalledTimes(1);
        listener.remove();
        adapter.remove();
    });

    it('keeps scan listeners local to each service and removes stale advertisements', async () => {
        jest.useFakeTimers();
        const { manager, native } = setup();
        const other = setup();
        const otherListener = jest.fn();
        other.manager.onNearbyDevicesChange(otherListener);
        const listener = jest.fn();
        const subscription = manager.onNearbyDevicesChange(listener);
        await manager.startDeviceScan({
            isKnownDevice: id => id === 'known',
            onError: jest.fn(),
        });
        const scan = native.startDeviceScan.mock.calls[0][2];
        scan(null, { id: 'known', localName: null });
        expect(listener).toHaveBeenCalledWith([expect.objectContaining({ id: 'known' })]);
        jest.advanceTimersByTime(3_000);
        expect(listener).toHaveBeenLastCalledWith([]);
        subscription.remove();
        scan(null, { id: 'known', localName: null });
        expect(listener).toHaveBeenCalledTimes(2);
        expect(otherListener).not.toHaveBeenCalled();
        await manager.stopDeviceScan();
        expect(jest.getTimerCount()).toBe(0);
    });

    describe('nearby devices without a running scan', () => {
        const setupScan = async () => {
            const context = setup();
            const nearby: string[][] = [];
            context.manager.onNearbyDevicesChange(devices =>
                nearby.push(devices.map(device => device.id)),
            );
            const startScan = () =>
                context.manager.startDeviceScan({ isKnownDevice: () => true, onError: jest.fn() });
            const advertise = (id: string) =>
                context.native.startDeviceScan.mock.calls.at(-1)?.[2](null, {
                    id,
                    localName: null,
                });
            await startScan();

            return { ...context, nearby, startScan, advertise };
        };

        it('keeps idle devices stale on a suspended scan until a fresh advertisement', async () => {
            jest.useFakeTimers();
            const { manager, startScan, advertise } = await setupScan();
            const published: Array<Array<{ id: string; isStale?: boolean }>> = [];
            manager.onNearbyDevicesChange(devices => published.push(devices));
            advertise('known');
            await manager.stopDeviceScan();
            expect(published.at(-1)).toEqual([
                expect.objectContaining({ id: 'known', isStale: true }),
            ]);

            // A resumed scan gives the stale device the usual time to advertise again.
            await jest.advanceTimersByTimeAsync(10 * 60_000);
            await startScan();
            await jest.advanceTimersByTimeAsync(2_000);
            expect(published).toHaveLength(2);
            advertise('known');
            expect(published.at(-1)).toEqual([expect.objectContaining({ id: 'known' })]);
            expect(published.at(-1)?.[0]?.isStale).toBeUndefined();

            await manager.stopDeviceScan();
            await startScan();
            await jest.advanceTimersByTimeAsync(3_000);
            expect(published.at(-1)).toEqual([]);
            await manager.stopDeviceScan();
        });

        it('forgets idle devices on a scan that is no longer needed', async () => {
            const { manager, nearby, startScan, advertise } = await setupScan();
            advertise('known');
            manager.forgetIdleDevices();
            await manager.stopDeviceScan();
            expect(nearby).toEqual([['known'], []]);

            await startScan();
            advertise('known');
            expect(nearby.at(-1)).toEqual(['known']);
            await manager.stopDeviceScan();
        });

        describe('a connection that fails after the scan stopped', () => {
            const setupFailingConnection = async () => {
                const context = await setupScan();
                const published: Array<Array<{ id: string; isStale?: boolean }>> = [];
                context.manager.onNearbyDevicesChange(devices => published.push(devices));
                let failConnection = () => {};
                context.native.devices.mockReturnValueOnce(
                    new Promise((_, reject) => {
                        failConnection = () => reject(new Error('Unavailable'));
                    }),
                );
                context.advertise('known');
                const connection = context.manager.connectDevice({ deviceId: 'known' });
                const finishConnection = async () => {
                    failConnection();
                    await connection;
                };

                return { ...context, published, finishConnection };
            };

            it('leaves the device stale on a suspended scan', async () => {
                const { manager, statuses, published, finishConnection } =
                    await setupFailingConnection();
                await manager.stopDeviceScan();
                await finishConnection();
                expect(statuses).toEqual(['connecting', 'connection-error']);
                expect(published.at(-1)).toEqual([
                    expect.objectContaining({ id: 'known', isStale: true }),
                ]);
            });

            it('forgets the device once idle devices were forgotten', async () => {
                const { manager, statuses, nearby, finishConnection } =
                    await setupFailingConnection();
                manager.forgetIdleDevices();
                await manager.stopDeviceScan();
                await finishConnection();
                expect(statuses).toEqual(['connecting', 'connection-error']);
                expect(nearby.at(-1)).toEqual([]);
            });

            it('keeps the device connectable once the scan runs again', async () => {
                const { manager, startScan, published, finishConnection } =
                    await setupFailingConnection();
                manager.forgetIdleDevices();
                await manager.stopDeviceScan();
                await startScan();
                await finishConnection();
                expect(published.at(-1)).toEqual([
                    expect.objectContaining({
                        id: 'known',
                        connectionStatus: expect.objectContaining({ type: 'connection-error' }),
                    }),
                ]);
                expect(published.at(-1)?.[0]?.isStale).toBeUndefined();
                await manager.stopDeviceScan();
            });
        });

        it('keeps a connected device when the scan stops', async () => {
            const { manager, native, nearby, advertise } = await setupScan();
            const { device } = createDevice();
            native.connectToDevice.mockResolvedValue(device);
            advertise('idle');
            advertise(device.id);
            await manager.connectDevice({ deviceId: device.id });
            manager.forgetIdleDevices();
            await manager.stopDeviceScan();
            expect(nearby.at(-1)).toEqual([device.id]);
        });

        it('shows an unchanged device again after the adapter was turned off and on', async () => {
            const { manager, native, nearby, startScan, advertise } = await setupScan();
            const adapter = jest.fn();
            manager.onAdapterStatusChange(adapter);
            const changeState = native.onStateChange.mock.calls[0]![0];
            advertise('known');

            changeState('PoweredOff');
            expect(nearby.at(-1)).toEqual([]);
            expect(adapter).toHaveBeenLastCalledWith(false);
            await manager.stopDeviceScan();
            changeState('PoweredOn');
            await startScan();
            advertise('known');
            expect(nearby.at(-1)).toEqual(['known']);
            await manager.stopDeviceScan();
        });
    });

    it('shares the connection with readers and removes the advertisement before reporting disconnection', async () => {
        const { manager, native } = setup();
        const { device, monitor, writeWithoutResponse } = createDevice();
        native.connectToDevice.mockResolvedValue(device);
        await manager.startDeviceScan({ isKnownDevice: () => false, onError: jest.fn() });
        native.startDeviceScan.mock.calls[0][2](null, device);
        await manager.stopDeviceScan();
        await manager.connectDevice({ deviceId: device.id });
        expect(manager.getConnectedDeviceIds()).toEqual([device.id]);
        const data = Buffer.from([1, 2]);
        await manager.write(device.id, data);
        expect(writeWithoutResponse).toHaveBeenCalledWith(data.toString('base64'));
        monitor.mock.calls[0]![0](null, { value: data.toString('base64') });
        await expect(manager.read(device.id)).resolves.toMatchObject({
            success: true,
            payload: data,
        });

        const events: string[] = [];
        manager.onNearbyDevicesChange(devices => events.push('nearby:' + devices.length));
        manager.onDeviceConnectionStatusChange(({ connectionStatus }) =>
            events.push(connectionStatus.type),
        );
        const pending = manager.read(device.id);
        native.onDeviceDisconnected.mock.calls[0][1](null, device);
        await expect(pending).resolves.toMatchObject({ success: false });
        expect(manager.isDeviceConnected(device.id)).toBe(false);
        expect(events).toEqual(['nearby:0', 'disconnected']);
    });

    it('releases the disconnect listener on each connection, even without a native device payload', async () => {
        const { manager, native, statuses } = setup();
        const { device } = createDevice();
        native.connectToDevice.mockResolvedValue(device);

        for (const index of [0, 1]) {
            const remove = jest.fn();
            native.onDeviceDisconnected.mockReturnValueOnce({ remove });
            statuses.length = 0;
            await manager.connectDevice({ deviceId: device.id });
            native.onDeviceDisconnected.mock.calls[index][1](null, null);
            expect(remove).toHaveBeenCalledTimes(1);
            expect(manager.getConnectedDeviceIds()).toEqual([]);
            expect(statuses).toEqual(['connecting', 'connected', 'disconnected']);
        }
    });

    it('reports disabled location services and logs only the BLE code', async () => {
        const { manager, native } = setup();
        const onError = jest.fn();
        await manager.startDeviceScan({ isKnownDevice: () => false, onError });
        const listener = native.startDeviceScan.mock.calls[0][2];
        listener(
            Object.assign(new Error(nativeDetail), {
                deviceID: nativeDetail,
                errorCode: BleErrorCode.LocationServicesDisabled,
            }),
            null,
        );

        expect(onError).toHaveBeenCalledWith('location-disabled');
        expectRedactedLog();
        expect(jest.mocked(console.error).mock.calls.flat()).toContain(
            BleErrorCode.LocationServicesDisabled,
        );
        await manager.stopDeviceScan();
    });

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

                return Promise.reject(new Error(nativeDetail));
            })
            .mockImplementation(() => {
                operations.push('started');

                return Promise.resolve();
            });

        await manager.startDeviceScan(params);
        expect(onError).toHaveBeenCalledWith('scan-failed');
        expectRedactedLog();
        await Promise.all([manager.stopDeviceScan(), manager.startDeviceScan(params)]);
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
        await manager.stopDeviceScan();
    });

    it('drops a queued start and advertisements of a scan stopped in the meantime', async () => {
        const { manager, native } = setup();
        const onError = jest.fn();
        const listener = jest.fn();
        manager.onNearbyDevicesChange(listener);
        let finishStopping = () => {};
        native.stopDeviceScan.mockImplementationOnce(
            () =>
                new Promise<void>(resolve => {
                    finishStopping = resolve;
                }),
        );

        const starting = manager.startDeviceScan({ isKnownDevice: () => true, onError });
        // Bluetooth turns off while the start awaits its native teardown.
        await new Promise(setImmediate);
        expect(native.stopDeviceScan).toHaveBeenCalledTimes(1);
        const stopping = manager.stopDeviceScan();
        finishStopping();
        await Promise.all([starting, stopping]);
        expect(native.startDeviceScan).not.toHaveBeenCalled();

        await manager.startDeviceScan({ isKnownDevice: () => true, onError });
        const scan = native.startDeviceScan.mock.calls[0][2];
        await manager.stopDeviceScan();
        scan(null, { id: 'known', localName: null });
        scan(new Error(nativeDetail), null);
        expect(listener).not.toHaveBeenCalled();
        expect(onError).not.toHaveBeenCalled();
    });

    it('retries once without MTU negotiation and reports a failed retry', async () => {
        const { manager, native, statuses } = setup();
        native.connectToDevice
            .mockRejectedValueOnce(
                Object.assign(new Error(), {
                    errorCode: BleErrorCode.DeviceMTUChangeFailed,
                }),
            )
            .mockRejectedValueOnce(new Error(nativeDetail));

        await manager.connectDevice({ deviceId: nativeDetail });
        expect(native.connectToDevice.mock.calls).toEqual([
            [nativeDetail, expect.objectContaining({ requestMTU: expect.any(Number) })],
            [nativeDetail, undefined],
        ]);
        expect(statuses).toEqual(['connecting', 'connection-error']);
        expectRedactedLog();
    });

    it('reports pairing only after waiting 500 ms for the proof of connection', async () => {
        jest.useFakeTimers();
        const { manager, native, statuses } = setup();
        const { device, writeWithResponse } = createDevice();
        writeWithResponse.mockImplementationOnce(
            () => new Promise(resolve => setTimeout(resolve, 600)),
        );
        native.connectToDevice.mockResolvedValue(device);

        const connecting = manager.connectDevice({ deviceId: device.id });
        await jest.advanceTimersByTimeAsync(499);
        expect(statuses).toEqual(['connecting']);
        await jest.advanceTimersByTimeAsync(1);
        expect(statuses).toEqual(['connecting', 'pairing']);
        expect(native.onDeviceDisconnected).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(100);
        await connecting;
        expect(statuses).toEqual(['connecting', 'pairing', 'connected']);
        expect(native.onDeviceDisconnected).toHaveBeenCalledTimes(1);
    });

    it('cancels the host connection and emits one terminal event when pairing is rejected', async () => {
        const { manager, native, statuses } = setup();
        const { device, writeWithResponse } = createDevice();
        writeWithResponse.mockRejectedValueOnce(new Error('Rejected'));
        native.connectToDevice.mockResolvedValue(device);

        await manager.connectDevice({ deviceId: device.id });
        expect(device.cancelConnection).toHaveBeenCalledTimes(1);
        expect(native.onDeviceDisconnected).not.toHaveBeenCalled();
        expect(statuses).toEqual(['connecting', 'pairing-canceled']);
        expect(manager.getConnectedDeviceIds()).toEqual([]);
    });

    describe('retry after a failed connection', () => {
        const pairingMode = 'KQ8BAAYAAAA=';
        const normalMode = 'KQ8AAAYAAAA=';

        const setupAdvertising = async () => {
            jest.useFakeTimers();
            const context = setup();
            const nearby: string[] = [];
            context.manager.onNearbyDevicesChange(devices =>
                nearby.push(devices.map(device => device.connectionStatus.type).join()),
            );
            await context.manager.startDeviceScan({
                isKnownDevice: () => true,
                onError: jest.fn(),
            });
            const advertise = (manufacturerData = normalMode) =>
                context.native.startDeviceScan.mock.calls[0][2](null, {
                    id: 'known',
                    localName: null,
                    manufacturerData,
                });
            const failConnection = async () => {
                context.native.devices.mockRejectedValueOnce(new Error('Unavailable'));
                await context.manager.connectDevice({ deviceId: 'known' });
            };
            // Advertises every second and returns the seconds until the device became connectable.
            const secondsUntilConnectable = async () => {
                for (let second = 1; second <= 120; second++) {
                    await jest.advanceTimersByTimeAsync(1_000);
                    advertise();
                    if (nearby.at(-1) === 'disconnected') return second;
                }
            };
            advertise();

            return { ...context, nearby, advertise, failConnection, secondsUntilConnectable };
        };

        it('makes a device that keeps advertising connectable again after a backoff', async () => {
            const { manager, statuses, nearby, failConnection, secondsUntilConnectable } =
                await setupAdvertising();
            await failConnection();
            expect(statuses).toEqual(['connecting', 'connection-error']);
            expect(nearby.at(-1)).toBe('connection-error');

            expect(await secondsUntilConnectable()).toBe(5);
            expect(statuses.at(-1)).toBe('disconnected');
            await manager.stopDeviceScan();
        });

        it('doubles the backoff with each failure up to a minute and resets it after connecting', async () => {
            const { manager, native, failConnection, secondsUntilConnectable } =
                await setupAdvertising();
            const delays: Array<number | undefined> = [];
            for (let attempt = 0; attempt < 6; attempt++) {
                await failConnection();
                delays.push(await secondsUntilConnectable());
            }
            expect(delays).toEqual([5, 10, 20, 40, 60, 60]);

            native.connectToDevice.mockResolvedValue(createDevice().device);
            await manager.connectDevice({ deviceId: 'known' });
            await failConnection();
            expect(await secondsUntilConnectable()).toBe(5);
            await manager.stopDeviceScan();
        });

        it('keeps a known device whose pairing failed in error until its retry is due', async () => {
            const { manager, native, statuses, nearby, advertise, secondsUntilConnectable } =
                await setupAdvertising();
            const { device, writeWithResponse } = createDevice();
            writeWithResponse.mockRejectedValue(new Error('Rejected'));
            native.connectToDevice.mockResolvedValue(device);

            await manager.connectDevice({ deviceId: 'known' });
            expect(statuses.at(-1)).toBe('pairing-canceled');
            expect(nearby.at(-1)).toBe('');
            advertise();
            expect(nearby.at(-1)).toBe('connection-error');
            expect(await secondsUntilConnectable()).toBe(5);

            await manager.connectDevice({ deviceId: 'known' });
            advertise();
            expect(await secondsUntilConnectable()).toBe(10);
            await manager.stopDeviceScan();
        });

        it('publishes a switch to pairing mode before the device becomes connectable again', async () => {
            const { manager, advertise, failConnection } = await setupAdvertising();
            await failConnection();
            for (let second = 0; second < 4; second++) {
                await jest.advanceTimersByTimeAsync(1_000);
                advertise();
            }
            const events: string[] = [];
            manager.onNearbyDevicesChange(([device]) =>
                events.push(
                    `nearby:${device?.connectionStatus.type}:${device?.manufacturerData[0]}`,
                ),
            );
            manager.onDeviceConnectionStatusChange(({ connectionStatus }) =>
                events.push(connectionStatus.type),
            );

            await jest.advanceTimersByTimeAsync(1_000);
            advertise(pairingMode);
            expect(events).toEqual(['nearby:disconnected:1', 'disconnected']);
            await manager.stopDeviceScan();
        });

        it('does not publish the expired error after a subscriber already connects again', async () => {
            const { manager, native, statuses, failConnection, secondsUntilConnectable } =
                await setupAdvertising();
            await failConnection();
            native.devices.mockReturnValueOnce(new Promise(() => {}));
            // Auto-connect reacts to the device becoming connectable.
            manager.onNearbyDevicesChange(([device]) => {
                if (device?.connectionStatus.type === 'disconnected') {
                    void manager.connectDevice({ deviceId: device.id });
                }
            });

            await secondsUntilConnectable();
            expect(statuses).toEqual(['connecting', 'connection-error', 'connecting']);
            await manager.stopDeviceScan();
        });
    });

    it('reports the first advertisement of each scan as a working scan', async () => {
        const { manager, native } = setup();
        const onScanSucceeded = jest.fn();
        const params = { isKnownDevice: () => false, onError: jest.fn(), onScanSucceeded };
        await manager.startDeviceScan(params);
        const scan = native.startDeviceScan.mock.calls[0][2];
        scan(new Error(nativeDetail), null);
        expect(onScanSucceeded).not.toHaveBeenCalled();
        // Any advertisement proves the scan works, also one of an unrelated device.
        scan(null, { id: 'other', localName: 'Other' });
        scan(null, { id: 'other', localName: 'Other' });
        expect(onScanSucceeded).toHaveBeenCalledTimes(1);

        await manager.startDeviceScan(params);
        native.startDeviceScan.mock.calls[1][2](null, { id: 'other', localName: 'Other' });
        expect(onScanSucceeded).toHaveBeenCalledTimes(2);
        await manager.stopDeviceScan();
    });

    describe('characteristic monitor errors', () => {
        const setupConnection = async () => {
            const context = setup();
            const created = createDevice();
            context.native.connectToDevice.mockResolvedValue(created.device);
            await context.manager.connectDevice({ deviceId: created.device.id });
            const failMonitor = (errorCode: number, monitor = created.monitor, call = 0) =>
                monitor.mock.calls[call]![0](
                    Object.assign(new Error(nativeDetail), { errorCode }),
                    null,
                );

            return { ...context, ...created, failMonitor };
        };

        it('releases the connection when a monitor fails', async () => {
            const { manager, device, monitorSubscription, statuses, failMonitor } =
                await setupConnection();
            failMonitor(403);
            expect(manager.getConnectedDeviceIds()).toEqual([]);
            expect(monitorSubscription.remove).toHaveBeenCalledTimes(3);
            expect(device.cancelConnection).toHaveBeenCalledTimes(1);
            expect(statuses).toEqual(['connecting', 'connected', 'connection-error']);
            expectRedactedLog();

            failMonitor(403);
            expect(device.cancelConnection).toHaveBeenCalledTimes(1);
            expect(statuses).toHaveLength(3);
        });

        it('ignores late callbacks of a released connection after connecting again', async () => {
            const { manager, native, device, monitor, pushMonitor, batteryMonitor, failMonitor } =
                await setupConnection();
            const onPush = jest.fn();
            const onBattery = jest.fn();
            manager.onDevicePushNotification(onPush);
            manager.onDeviceBatteryLevelChange(onBattery);
            const [disconnect] = native.onDeviceDisconnected.mock.calls[0].slice(1);
            const old = Buffer.from([1]).toString('base64');
            failMonitor(403, batteryMonitor);
            // ble-plx removes the monitors asynchronously, so they can still deliver values.
            monitor.mock.calls[0]![0](null, { value: old });
            pushMonitor.mock.calls[0]![0](null, { value: old });
            batteryMonitor.mock.calls[0]![0](null, { value: old });

            await manager.connectDevice({ deviceId: device.id });
            disconnect(null, null);
            expect(manager.getConnectedDeviceIds()).toEqual([device.id]);
            const current = Buffer.from([2]);
            monitor.mock.calls[1]![0](null, { value: current.toString('base64') });
            await expect(manager.read(device.id)).resolves.toMatchObject({ payload: current });
            expect(onPush).not.toHaveBeenCalled();
            expect(onBattery).not.toHaveBeenCalled();
        });

        it('ignores a monitor ended by disconnection or of a replaced connection', async () => {
            const { manager, device, statuses, failMonitor } = await setupConnection();
            failMonitor(2);
            failMonitor(201);
            await manager.connectDevice({ deviceId: device.id });
            failMonitor(403);
            expect(manager.getConnectedDeviceIds()).toEqual([device.id]);
            expect(device.cancelConnection).not.toHaveBeenCalled();
            expect(statuses).toEqual(['connecting', 'connected', 'connecting', 'connected']);
        });
    });

    it('releases the native connection when setting it up fails', async () => {
        const { manager, native, statuses } = setup();
        const { device, monitorSubscription } = createDevice();
        native.connectToDevice.mockResolvedValue({
            ...device,
            characteristicsForService: () => Promise.reject(new Error(nativeDetail)),
        });
        await manager.connectDevice({ deviceId: device.id });
        expect(device.cancelConnection).toHaveBeenCalledTimes(1);
        expect(statuses).toEqual(['connecting', 'connection-error']);

        native.connectToDevice.mockResolvedValue(device);
        native.onDeviceDisconnected.mockImplementationOnce(() => {
            throw new Error(nativeDetail);
        });
        await manager.connectDevice({ deviceId: device.id });
        expect(device.cancelConnection).toHaveBeenCalledTimes(2);
        expect(monitorSubscription.remove).toHaveBeenCalledTimes(3);
        expect(manager.getConnectedDeviceIds()).toEqual([]);
        expect(statuses.slice(-2)).toEqual(['connecting', 'connection-error']);
    });

    it('distinguishes a removed pairing from failure to discover characteristics', async () => {
        const { manager, native, statuses } = setup();
        native.devices.mockRejectedValueOnce(Object.assign(new Error(), { iosErrorCode: 14 }));
        await manager.connectDevice({ deviceId: 'known' });
        expect(statuses).toEqual(['connecting', 'pairing-error']);

        native.devices.mockResolvedValueOnce([
            {
                isConnected: () => Promise.resolve(true),
                cancelConnection: () => Promise.resolve(),
                discoverAllServicesAndCharacteristics: () =>
                    Promise.reject(new Error('Unavailable')),
            },
        ]);
        await manager.connectDevice({ deviceId: 'known' });
        expect(statuses.slice(-2)).toEqual(['connecting', 'connection-error']);
    });
});
