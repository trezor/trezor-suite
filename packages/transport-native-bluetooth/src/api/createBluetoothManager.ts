import {
    BleError,
    BleErrorCode,
    BleManager,
    type DeviceId,
    LogLevel,
    type Subscription,
} from 'react-native-ble-plx';

import { EventEmitter } from 'events';

import { type readMessageBuffer } from '@trezor/transport-common';
import { type TimerId } from '@trezor/type-utils';

import { createDeviceConnections } from './deviceConnections';
import { errorLog } from './errorLog';
import { createNearbyDevices } from './nearbyDevices';
import {
    type BluetoothDevice,
    type DeviceBatteryLevelChangeEvent,
    type DeviceConnectionStatusChangeEvent,
    type DevicePushNotificationEvent,
    type IsKnownDevice,
} from './types';
import { isRelevantScannedDevice, toBluetoothDevice } from './utils';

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
    const nearbyDevices = createNearbyDevices({
        onNearbyDevicesChange: nearbyChanged.emit,
        onConnectionStatusChange: connectionChanged.emit,
    });
    const connections = createDeviceConnections({
        getBleManager,
        updateConnectionStatus: nearbyDevices.updateConnectionStatus,
        onDisconnected: deviceId => {
            // Remove the advertisement first so a synchronous subscriber cannot reconnect at once.
            nearbyDevices.removeDevice(deviceId);
            connectionChanged.emit({ deviceId, connectionStatus: { type: 'disconnected' } });
        },
        onPushNotification: (deviceId, data) => pushNotification.emit({ deviceId, data }),
        onBatteryLevelChange: (deviceId, data) => batteryChanged.emit({ deviceId, data }),
    });

    let removalTimer: TimerId | undefined;
    let scanStartedAt = 0;
    let scanQueue = Promise.resolve();
    // Bumped by every scan start and stop. A start still waiting in the queue, or the callback of a
    // scan stopped since, belongs to an outdated generation and must not touch nearby devices.
    let scanGeneration = 0;

    const removeStaleDevices = () => {
        removalTimer = setTimeout(removeStaleDevices, 1000);
        nearbyDevices.removeStaleDevices(scanStartedAt);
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
                    nearbyDevices.recordAdvertisement(toBluetoothDevice(device));
                }
            });
            if (!isCurrentScan()) return;

            nearbyDevices.keepIdleDevices();
            if (removalTimer === undefined) {
                scanStartedAt = Date.now();
                removeStaleDevices();
            }
        }).catch(handleScanError);
    };

    const stopDeviceScan: BluetoothManager['stopDeviceScan'] = () => {
        scanGeneration++;
        clearTimeout(removalTimer);
        removalTimer = undefined;
        nearbyDevices.markIdleDevicesStale();

        return enqueueScanOperation(() => getBleManager().stopDeviceScan()).catch(() =>
            errorLog('Failed to stop scan'),
        );
    };

    return {
        onAdapterStatusChange: listener =>
            getBleManager().onStateChange(state => {
                const isEnabled = state === 'PoweredOn';
                if (!isEnabled) nearbyDevices.dropIdleDevices();
                listener(isEnabled);
            }, true),
        onNearbyDevicesChange: nearbyChanged.subscribe,
        onDeviceConnectionStatusChange: connectionChanged.subscribe,
        onDevicePushNotification: pushNotification.subscribe,
        onDeviceBatteryLevelChange: batteryChanged.subscribe,
        startDeviceScan,
        stopDeviceScan,
        forgetIdleDevices: nearbyDevices.dropIdleDevices,
        ...connections,
    };
};
