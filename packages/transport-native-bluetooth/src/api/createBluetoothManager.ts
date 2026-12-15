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
    type DeviceConnectionStatus,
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
    // Called on the first advertisement of a scan, which proves that the scan works.
    onScanSucceeded?: () => void;
};

type Subscribe<T> = (listener: (event: T) => void) => Subscription;

type Connection = {
    write: Characteristic;
    // Characteristic monitors and the disconnection listener.
    subscriptions: Subscription[];
};

export type BluetoothManager = {
    onAdapterStatusChange: Subscribe<boolean>;
    onNearbyDevicesChange: Subscribe<BluetoothDevice[]>;
    onDeviceConnectionStatusChange: Subscribe<DeviceConnectionStatusChangeEvent>;
    onDevicePushNotification: Subscribe<DevicePushNotificationEvent>;
    onDeviceBatteryLevelChange: Subscribe<DeviceBatteryLevelChangeEvent>;
    startDeviceScan: (params: StartDeviceScanParams) => Promise<void>;
    /**
     * Stops the scan. Idle devices stay visible as stale until they advertise again, e.g. when
     * the scan is only suspended in the background.
     */
    stopDeviceScan: () => Promise<void>;
    /**
     * Drops idle devices right away, e.g. when no scan is needed anymore, so that only a fresh
     * advertisement shows them again.
     */
    forgetIdleDevices: () => void;
    connectDevice: (params: { deviceId: DeviceId; timeoutMs?: number }) => Promise<void>;
    isDeviceConnected: (deviceId: DeviceId) => boolean;
    getConnectedDeviceIds: () => DeviceId[];
    read: ReturnType<typeof readMessageBuffer>['read'];
    cancelRead: (deviceId: DeviceId) => void;
    write: (deviceId: DeviceId, message: Buffer) => Promise<void>;
};

export type BluetoothManagerDep = { bluetoothManager: BluetoothManager };

// A device that failed to connect or pair keeps advertising and so never goes stale. Its error is
// reset after a delay that doubles with each consecutive failure, which makes it connectable again
// for auto-connect without a retry storm.
const RETRY_INITIAL_DELAY_MS = 5_000;
const RETRY_MAX_DELAY_MS = 60_000;

const getRetryDelay = (failureCount: number) =>
    Math.min(RETRY_INITIAL_DELAY_MS * 2 ** (failureCount - 1), RETRY_MAX_DELAY_MS);

const isConnectionFailure = ({ type }: DeviceConnectionStatus) =>
    type === 'connection-error' || type === 'pairing-canceled' || type === 'pairing-error';

const PENDING_RETRY_STATUS = { type: 'connection-error', error: 'Connection failed' } as const;

const EXPECTED_MONITOR_ERROR_CODES: BleErrorCode[] = [
    BleErrorCode.OperationCancelled,
    BleErrorCode.DeviceDisconnected,
];

// The filter policy, device color and device model, as parsed by @suite-common/bluetooth.
const MANUFACTURER_DATA_LENGTH = 3;
// A device keeps advertising complete manufacturer data while in pairing mode. Without it for this
// long, the device may have left pairing mode, so its last complete data is no longer kept.
const MANUFACTURER_DATA_RETENTION_MS = 10_000;

const hasCompleteManufacturerData = ({ manufacturerData }: BluetoothDevice) =>
    manufacturerData.length >= MANUFACTURER_DATA_LENGTH;

// Whether the parsed manufacturer data differ, i.e. whether it is complete and its filter policy,
// which includes pairing mode. Device color and model do not change.
const hasManufacturerDataChanged = (previous: BluetoothDevice, next: BluetoothDevice) =>
    hasCompleteManufacturerData(previous) !== hasCompleteManufacturerData(next) ||
    previous.manufacturerData[0] !== next.manufacturerData[0];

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
    // Verbose native logs include device identifiers and payloads, so they are opt-in for development.
    if (process.env.EXPO_PUBLIC_IS_NATIVE_BLUETOOTH_LOGGER_ENABLED === 'true') {
        manager.setLogLevel(LogLevel.Verbose);
    }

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
    // Kept apart from nearby devices, which drop a device on a pairing failure.
    const retryBackoffs = new Map<DeviceId, { failureCount: number; retryAt: number }>();
    const completeManufacturerDataTimestamps = new Map<DeviceId, number>();
    // Bumped by every status change of a device. A subscriber to nearby devices can change the
    // status again before the previous status is published, e.g. by auto-connecting to the device.
    const statusRevisions = new Map<DeviceId, number>();
    let removalTimer: TimerId | undefined;
    // Stale devices get the same time to advertise again after a scan starts as any other device.
    let scanStartedAt = 0;
    let scanQueue = Promise.resolve();
    // Bumped by every scan start and stop. A start still waiting in the queue, or the callback of a
    // scan stopped since, belongs to an outdated generation and must not touch nearby devices.
    let scanGeneration = 0;

    const updateConnection = (event: DeviceConnectionStatusChangeEvent) => {
        const { deviceId, connectionStatus } = event;
        if (isConnectionFailure(connectionStatus)) {
            const failureCount = (retryBackoffs.get(deviceId)?.failureCount ?? 0) + 1;
            retryBackoffs.set(deviceId, {
                failureCount,
                retryAt: Date.now() + getRetryDelay(failureCount),
            });
        } else if (connectionStatus.type === 'connected') {
            retryBackoffs.delete(deviceId);
        }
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
        const revision = (statusRevisions.get(deviceId) ?? 0) + 1;
        statusRevisions.set(deviceId, revision);
        // Publish the advertisement with the status first, so a synchronous subscriber never sees
        // the new status together with an outdated advertisement, e.g. from before pairing mode.
        nearbyChanged.emit(nearbyDevices);
        // A status changed by a subscriber in the meantime is already published and stays current.
        if (statusRevisions.get(deviceId) !== revision) return;

        connectionChanged.emit(event);
    };

    const isRetryPending = (deviceId: DeviceId) => {
        const backoff = retryBackoffs.get(deviceId);

        return backoff !== undefined && Date.now() < backoff.retryAt;
    };

    const recordAdvertisement = (device: Device) => {
        const next = toBluetoothDevice(device);
        const previous = nearbyDevices.find(nearby => nearby.id === next.id);
        if (hasCompleteManufacturerData(next)) {
            completeManufacturerDataTimestamps.set(next.id, next.lastUpdatedTimestamp);
        }
        if (!previous) {
            // A device dropped after a failed pairing returns in error until its retry is due.
            if (isRetryPending(next.id)) next.connectionStatus = PENDING_RETRY_STATUS;
            nearbyDevices = [next, ...nearbyDevices];
            nearbyChanged.emit(nearbyDevices);

            return;
        }

        next.connectionStatus = previous.connectionStatus;
        // An advertisement without complete manufacturer data says nothing about pairing mode, so it
        // must not make a device in pairing mode look connectable.
        const completeDataAge =
            next.lastUpdatedTimestamp - (completeManufacturerDataTimestamps.get(next.id) ?? 0);
        if (
            !hasCompleteManufacturerData(next) &&
            hasCompleteManufacturerData(previous) &&
            completeDataAge < MANUFACTURER_DATA_RETENTION_MS
        ) {
            next.manufacturerData = previous.manufacturerData;
        }
        nearbyDevices = nearbyDevices.map(nearby => (nearby.id === next.id ? next : nearby));
        if (previous.connectionStatus.type === 'connection-error' && !isRetryPending(next.id)) {
            updateConnection({ deviceId: next.id, connectionStatus: { type: 'disconnected' } });
        } else if (previous.isStale || hasManufacturerDataChanged(previous, next)) {
            nearbyChanged.emit(nearbyDevices);
        }
    };

    // Only an idle device is known from its advertisements alone.
    const isIdle = ({ connectionStatus: { type } }: BluetoothDevice) =>
        type === 'disconnected' || type === 'connection-error';

    // Without a running scan, nothing tells whether an idle device is still around. Dropping it
    // leaves only a fresh advertisement to make it nearby and connectable again, e.g. after a power
    // cycle, which clears the app's nearby devices.
    const dropIdleDevices = () => {
        const remaining = nearbyDevices.filter(device => !isIdle(device));
        if (remaining.length === nearbyDevices.length) return;

        nearbyDevices = remaining;
        nearbyChanged.emit(nearbyDevices);
    };

    // A suspended scan, e.g. in the background or behind a system dialog, keeps idle devices
    // visible, but only a fresh advertisement makes them connectable again.
    const markIdleDevicesStale = () => {
        if (!nearbyDevices.some(device => isIdle(device) && !device.isStale)) return;

        nearbyDevices = nearbyDevices.map(device =>
            isIdle(device) ? { ...device, isStale: true } : device,
        );
        nearbyChanged.emit(nearbyDevices);
    };

    const removeStaleDevices = () => {
        removalTimer = setTimeout(removeStaleDevices, 1000);
        const cutoff = Date.now() - 3_000;
        const remaining = nearbyDevices.filter(
            device =>
                !isIdle(device) || Math.max(device.lastUpdatedTimestamp, scanStartedAt) > cutoff,
        );
        // A device that is gone once its retry is due starts over when it comes back.
        retryBackoffs.forEach((_, deviceId) => {
            if (!isRetryPending(deviceId) && !remaining.some(device => device.id === deviceId)) {
                retryBackoffs.delete(deviceId);
            }
        });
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

    const startDeviceScan: BluetoothManager['startDeviceScan'] = ({
        isKnownDevice,
        onError,
        onScanSucceeded,
    }) => {
        const generation = ++scanGeneration;
        let hasScanSucceeded = false;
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

                    return;
                }
                if (device && !hasScanSucceeded) {
                    hasScanSucceeded = true;
                    onScanSucceeded?.();
                }
                if (device && isRelevantScannedDevice(device, isKnownDevice)) {
                    recordAdvertisement(device);
                }
            });
            if (isCurrentScan() && removalTimer === undefined) {
                scanStartedAt = Date.now();
                removeStaleDevices();
            }
        }).catch(handleScanError);
    };

    const stopDeviceScan: BluetoothManager['stopDeviceScan'] = () => {
        scanGeneration++;
        clearTimeout(removalTimer);
        removalTimer = undefined;
        markIdleDevicesStale();

        return enqueueScanOperation(() => getBleManager().stopDeviceScan()).catch(() =>
            errorLog('Failed to stop scan'),
        );
    };

    const cancelConnection = (device: Device) =>
        device.cancelConnection().catch(() => errorLog('Failed to cancel connection'));

    // Releases a connection unless it was released or replaced already. ble-plx removes monitors
    // and listeners asynchronously, so their late callbacks must check the connection first.
    const releaseConnection = (deviceId: DeviceId, connection: Connection) => {
        if (connectedDevices.get(deviceId) !== connection) return false;

        connectedDevices.delete(deviceId);
        connection.subscriptions.forEach(subscription => subscription.remove());
        readBuffer.cancelRead(deviceId);

        return true;
    };

    const handleDeviceDisconnected = (
        deviceId: DeviceId,
        connection: Connection,
        error: BleError | null,
    ) => {
        if (!releaseConnection(deviceId, connection)) return;

        if (error) errorLog('Device disconnected error', error);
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
        let device: Device | undefined;
        const subscriptions: Subscription[] = [];
        try {
            const manager = getBleManager();
            device = await findAndConnectDevice(manager, deviceId, timeoutMs);
            const { write, notify, push, battery } = await discoverCharacteristics(device);

            try {
                await verifyConnection(write, () =>
                    updateConnection({ deviceId, connectionStatus: { type: 'pairing' } }),
                );
            } catch {
                updateConnection({ deviceId, connectionStatus: { type: 'pairing-canceled' } });
                // Rejecting the pairing on the host can leave the connection open.
                await cancelConnection(device);

                return;
            }

            const connectedDevice = device;
            const connection: Connection = { write, subscriptions };
            const handleMonitorError = (error: BleError) => {
                // Monitors also end when the connection is released or lost, which is handled
                // elsewhere. A late error of a replaced connection must not release the new one.
                if (
                    EXPECTED_MONITOR_ERROR_CODES.includes(error.errorCode) ||
                    !releaseConnection(deviceId, connection)
                ) {
                    return;
                }

                errorLog('Monitor error', error);
                void cancelConnection(connectedDevice);
                updateConnection({
                    deviceId,
                    connectionStatus: { type: 'connection-error', error: 'Connection failed' },
                });
            };
            // Pushed one by one, so a failure releases the subscriptions registered before it.
            // A late value of a released or replaced connection must not reach the new one.
            const monitor = (characteristic: Characteristic, onValue: (value: string) => void) =>
                subscriptions.push(
                    monitorCharacteristic(
                        characteristic,
                        value => {
                            if (connectedDevices.get(deviceId) === connection) onValue(value);
                        },
                        handleMonitorError,
                    ),
                );
            monitor(notify, value => readBuffer.onMessage(deviceId, Buffer.from(value, 'base64')));
            monitor(push, value =>
                pushNotification.emit({ deviceId, data: base64ToByteArray(value) }),
            );
            monitor(battery, value =>
                batteryChanged.emit({ deviceId, data: base64ToByteArray(value) }),
            );
            subscriptions.push(
                manager.onDeviceDisconnected(device.id, error =>
                    handleDeviceDisconnected(deviceId, connection, error),
                ),
            );
            connectedDevices
                .get(deviceId)
                ?.subscriptions.forEach(subscription => subscription.remove());
            connectedDevices.set(deviceId, connection);
            updateConnection({ deviceId, connectionStatus: { type: 'connected' } });
        } catch (error) {
            errorLog('Error connecting to device', error);
            // Release a connection that is open but unusable before anyone can retry it.
            subscriptions.forEach(subscription => subscription.remove());
            if (device) await cancelConnection(device);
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
            getBleManager().onStateChange(state => {
                const isEnabled = state === 'PoweredOn';
                if (!isEnabled) dropIdleDevices();
                listener(isEnabled);
            }, true),
        onNearbyDevicesChange: nearbyChanged.subscribe,
        onDeviceConnectionStatusChange: connectionChanged.subscribe,
        onDevicePushNotification: pushNotification.subscribe,
        onDeviceBatteryLevelChange: batteryChanged.subscribe,
        startDeviceScan,
        stopDeviceScan,
        forgetIdleDevices: dropIdleDevices,
        connectDevice,
        isDeviceConnected: deviceId => connectedDevices.has(deviceId),
        getConnectedDeviceIds: () => Array.from(connectedDevices.keys()),
        read,
        cancelRead: readBuffer.cancelRead,
        write,
    };
};
