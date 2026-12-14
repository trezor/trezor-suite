import {
    BleError,
    BleErrorCode,
    BleManager,
    type Characteristic,
    type Device,
    type DeviceId,
    LogLevel,
    type Subscription,
} from 'react-native-ble-plx';

import { EventEmitter } from 'events';

import { readMessageBuffer } from '@trezor/transport-common';
import { type TimerId } from '@trezor/type-utils';

import {
    discoverCharacteristics,
    findAndConnectDevice,
    monitorCharacteristic,
    verifyConnection,
} from './bluetoothConnection';
import {
    type BluetoothDevice,
    type DeviceBatteryLevelChangeEvent,
    type DeviceConnectionStatusChangeEvent,
    type DevicePushNotificationEvent,
    type IsKnownDevice,
} from './types';
import { base64ToByteArray, isRelevantScannedDevice, toBluetoothDevice } from './utils';

type NativeBleManager = Pick<
    BleManager,
    | 'onStateChange'
    | 'startDeviceScan'
    | 'stopDeviceScan'
    | 'devices'
    | 'connectedDevices'
    | 'connectToDevice'
    | 'onDeviceDisconnected'
>;

export type BluetoothManagerDeps = {
    createBleManager: () => NativeBleManager;
};

type StartDeviceScanParams = {
    isKnownDevice: IsKnownDevice;
    onError: (reason: 'location-disabled' | 'scan-failed') => void;
};

type Subscribe<T> = (listener: (event: T) => void) => Subscription;

type Connection = {
    device: Device;
    write: Characteristic;
    disconnection: Subscription;
};

export type BluetoothManager = {
    onAdapterStatusChange: Subscribe<boolean>;
    onNearbyDevicesChange: Subscribe<BluetoothDevice[]>;
    onDeviceConnectionStatusChange: Subscribe<DeviceConnectionStatusChangeEvent>;
    onDevicePushNotification: Subscribe<DevicePushNotificationEvent>;
    onDeviceBatteryLevelChange: Subscribe<DeviceBatteryLevelChangeEvent>;
    startDeviceScan: (params: StartDeviceScanParams) => Promise<void>;
    stopDeviceScan: () => Promise<void>;
    connectDevice: (params: { deviceId: DeviceId; timeoutMs?: number }) => Promise<void>;
    isDeviceConnected: (deviceId: DeviceId) => boolean;
    getConnectedDeviceIds: () => DeviceId[];
    read: ReturnType<typeof readMessageBuffer>['read'];
    cancelRead: (deviceId: DeviceId) => void;
    write: (deviceId: DeviceId, message: Buffer) => Promise<void>;
};

export type BluetoothManagerDep = { bluetoothManager: BluetoothManager };

// CBError.Code.peerRemovedPairingInformation is missing from ble-plx's iOS enum.
const PEER_REMOVED_PAIRING_INFORMATION: number = 14;

const errorLog = (message: string, error?: unknown) => {
    // Native error messages can include device identifiers.
    if (error instanceof BleError && typeof error.errorCode === 'number') {
        console.error('BluetoothManager', message, error.errorCode);
    } else {
        console.error('BluetoothManager', message);
    }
};

const createBleManager = () => {
    const manager = new BleManager();
    manager.setLogLevel(LogLevel.Verbose);

    return manager;
};

const createEvent = <T>() => {
    const emitter = new EventEmitter();
    const subscribe: Subscribe<T> = listener => {
        emitter.on('change', listener);

        return { remove: () => emitter.off('change', listener) };
    };

    return { subscribe, emit: (value: T) => emitter.emit('change', value) };
};

export const createBluetoothManager = (
    deps: BluetoothManagerDeps = { createBleManager },
): BluetoothManager => {
    // Constructing the native manager can trigger the iOS permission prompt.
    let native: NativeBleManager | undefined;
    const getBleManager = () => (native ??= deps.createBleManager());

    const nearbyChanged = createEvent<BluetoothDevice[]>();
    const connectionChanged = createEvent<DeviceConnectionStatusChangeEvent>();
    const pushNotification = createEvent<DevicePushNotificationEvent>();
    const batteryChanged = createEvent<DeviceBatteryLevelChangeEvent>();
    const readBuffer = readMessageBuffer();
    const connectedDevices = new Map<DeviceId, Connection>();
    let nearbyDevices: BluetoothDevice[] = [];
    let removalTimer: TimerId | undefined;
    let scanQueue = Promise.resolve();
    // Bumped by every scan start and stop. A start still waiting in the queue, or the callback of a
    // scan stopped since, belongs to an outdated generation and must not touch nearby devices.
    let scanGeneration = 0;

    const updateConnection = (event: DeviceConnectionStatusChangeEvent) => {
        const { deviceId, connectionStatus } = event;
        if (
            connectionStatus.type === 'pairing-canceled' ||
            connectionStatus.type === 'pairing-error'
        ) {
            nearbyDevices = nearbyDevices.filter(device => device.id !== deviceId);
        } else {
            nearbyDevices = nearbyDevices.map(device =>
                device.id === deviceId
                    ? { ...device, lastUpdatedTimestamp: Date.now(), connectionStatus }
                    : device,
            );
        }
        connectionChanged.emit(event);
        nearbyChanged.emit(nearbyDevices);
    };

    const recordAdvertisement = (device: Device) => {
        const next = toBluetoothDevice(device);
        const index = nearbyDevices.findIndex(previous => previous.id === next.id);
        const previous = nearbyDevices[index];
        if (previous) {
            next.connectionStatus = previous.connectionStatus;
            nearbyDevices[index] = next;
            if (next.manufacturerData[0] === previous.manufacturerData[0]) return;
        } else {
            nearbyDevices.unshift(next);
        }
        nearbyChanged.emit(nearbyDevices);
    };

    const removeStaleDevices = () => {
        removalTimer = setTimeout(removeStaleDevices, 1000);
        const cutoff = Date.now() - 3_000;
        const remaining = nearbyDevices.filter(
            ({ lastUpdatedTimestamp, connectionStatus: { type } }) =>
                (type !== 'disconnected' && type !== 'connection-error') ||
                lastUpdatedTimestamp > cutoff,
        );
        if (remaining.length !== nearbyDevices.length) {
            nearbyDevices = remaining;
            nearbyChanged.emit(nearbyDevices);
        }
    };

    // Callers stop and restart the scan without awaiting (e.g. on app state changes), but the
    // Android scanner rejects a new scan while the previous one is still stopping. Serializing
    // the operations here keeps a quick stop+start from failing the restart.
    const enqueueScanOperation = (operation: () => Promise<void>) => {
        scanQueue = scanQueue.then(operation, operation);

        return scanQueue;
    };

    const startDeviceScan: BluetoothManager['startDeviceScan'] = ({ isKnownDevice, onError }) => {
        const generation = ++scanGeneration;
        const isCurrentScan = () => generation === scanGeneration;
        const handleScanError = (error: unknown) => {
            if (!isCurrentScan()) return;

            errorLog('Scan error', error);
            onError(
                error instanceof BleError &&
                    error.errorCode === BleErrorCode.LocationServicesDisabled
                    ? 'location-disabled'
                    : 'scan-failed',
            );
        };

        return enqueueScanOperation(async () => {
            if (!isCurrentScan()) return;

            const manager = getBleManager();
            await manager.stopDeviceScan();
            if (!isCurrentScan()) return;

            // New firmware only advertises service UUIDs while pairing. Duplicates refresh last seen.
            await manager.startDeviceScan(null, { allowDuplicates: true }, (error, device) => {
                if (!isCurrentScan()) return;

                if (error) {
                    handleScanError(error);
                } else if (device && isRelevantScannedDevice(device, isKnownDevice)) {
                    recordAdvertisement(device);
                }
            });
            if (isCurrentScan() && removalTimer === undefined) removeStaleDevices();
        }).catch(handleScanError);
    };

    const stopDeviceScan = () => {
        scanGeneration++;
        clearTimeout(removalTimer);
        removalTimer = undefined;

        return enqueueScanOperation(() => getBleManager().stopDeviceScan()).catch(() =>
            errorLog('Failed to stop scan'),
        );
    };

    const handleDeviceDisconnected = (deviceId: DeviceId, error: BleError | null) => {
        if (error) errorLog('Device disconnected error', error);
        const connection = connectedDevices.get(deviceId);
        if (!connection) return;

        connection.disconnection.remove();
        readBuffer.cancelRead(deviceId);
        connectedDevices.delete(deviceId);
        // Remove the advertisement first so a synchronous subscriber cannot immediately reconnect.
        nearbyDevices = nearbyDevices.filter(nearby => nearby.id !== deviceId);
        nearbyChanged.emit(nearbyDevices);
        connectionChanged.emit({ deviceId, connectionStatus: { type: 'disconnected' } });
    };

    const connectDevice: BluetoothManager['connectDevice'] = async ({
        deviceId,
        timeoutMs = 5_000,
    }) => {
        updateConnection({ deviceId, connectionStatus: { type: 'connecting' } });
        try {
            const manager = getBleManager();
            const device = await findAndConnectDevice(manager, deviceId, timeoutMs);
            const { write, notify, push, battery } = await discoverCharacteristics(device);

            try {
                await verifyConnection(write, () =>
                    updateConnection({ deviceId, connectionStatus: { type: 'pairing' } }),
                );
            } catch {
                updateConnection({ deviceId, connectionStatus: { type: 'pairing-canceled' } });
                // Rejecting the pairing on the host can leave the connection open.
                await device
                    .cancelConnection()
                    .catch(() => errorLog('Failed to cancel connection'));

                return;
            }

            monitorCharacteristic(notify, value =>
                readBuffer.onMessage(deviceId, Buffer.from(value, 'base64')),
            );
            monitorCharacteristic(push, value =>
                pushNotification.emit({ deviceId, data: base64ToByteArray(value) }),
            );
            monitorCharacteristic(battery, value =>
                batteryChanged.emit({ deviceId, data: base64ToByteArray(value) }),
            );
            const disconnection = manager.onDeviceDisconnected(device.id, error =>
                handleDeviceDisconnected(deviceId, error),
            );
            connectedDevices.get(deviceId)?.disconnection.remove();
            connectedDevices.set(deviceId, { device, write, disconnection });
            updateConnection({ deviceId, connectionStatus: { type: 'connected' } });
        } catch (error) {
            errorLog('Error connecting to device', error);
            const wasPairingRemoved =
                error instanceof BleError &&
                (error.iosErrorCode === PEER_REMOVED_PAIRING_INFORMATION ||
                    error.reason === 'Peer removed pairing information');
            updateConnection({
                deviceId,
                connectionStatus: wasPairingRemoved
                    ? { type: 'pairing-error', error: 'Peer removed pairing information' }
                    : { type: 'connection-error', error: 'Connection failed' },
            });
        }
    };

    const read: BluetoothManager['read'] = (deviceId, signal) => {
        if (!connectedDevices.has(deviceId)) throw new Error('Device disconnected or not found.');

        return readBuffer.read(deviceId, signal);
    };

    const write: BluetoothManager['write'] = async (deviceId, message) => {
        const connection = connectedDevices.get(deviceId);
        if (!connection) throw new Error('Device not found for writing');

        try {
            await connection.write.writeWithoutResponse(message.toString('base64'));
        } catch (error) {
            errorLog('Write failed', error);
        }
    };

    return {
        onAdapterStatusChange: listener =>
            getBleManager().onStateChange(state => listener(state === 'PoweredOn'), true),
        onNearbyDevicesChange: nearbyChanged.subscribe,
        onDeviceConnectionStatusChange: connectionChanged.subscribe,
        onDevicePushNotification: pushNotification.subscribe,
        onDeviceBatteryLevelChange: batteryChanged.subscribe,
        startDeviceScan,
        stopDeviceScan,
        connectDevice,
        isDeviceConnected: deviceId => connectedDevices.has(deviceId),
        getConnectedDeviceIds: () => Array.from(connectedDevices.keys()),
        read,
        cancelRead: readBuffer.cancelRead,
        write,
    };
};
