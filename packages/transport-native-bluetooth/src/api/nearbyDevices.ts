import { type DeviceId } from 'react-native-ble-plx';

import {
    type BluetoothDevice,
    type DeviceConnectionStatus,
    type DeviceConnectionStatusChangeEvent,
} from './types';

type NearbyDevicesDeps = {
    onNearbyDevicesChange: (devices: BluetoothDevice[]) => void;
    onConnectionStatusChange: (event: DeviceConnectionStatusChangeEvent) => void;
};

export type NearbyDevices = {
    updateConnectionStatus: (event: DeviceConnectionStatusChangeEvent) => void;
    recordAdvertisement: (device: BluetoothDevice) => void;
    dropIdleDevices: () => void;
    markIdleDevicesStale: () => void;
    keepIdleDevices: () => void;
    removeStaleDevices: (scanStartedAt: number) => void;
    removeDevice: (deviceId: DeviceId) => void;
};

// A device that failed to connect or pair keeps advertising and so never goes stale. Its error is
// reset after a delay that doubles with each consecutive failure, which makes it connectable again
// for auto-connect without a retry storm.
const RETRY_INITIAL_DELAY_MS = 5_000;
const RETRY_MAX_DELAY_MS = 60_000;

// An idle device that has not advertised for this long is gone.
const STALE_DEVICE_TIMEOUT_MS = 3_000;

// The filter policy, device color and device model, as parsed by @suite-common/bluetooth.
const MANUFACTURER_DATA_LENGTH = 3;
// A device keeps advertising complete manufacturer data while in pairing mode. Without it for this
// long, the device may have left pairing mode, so its last complete data is no longer kept.
const MANUFACTURER_DATA_RETENTION_MS = 10_000;

const PENDING_RETRY_STATUS = { type: 'connection-error', error: 'Connection failed' } as const;

const getRetryDelay = (failureCount: number) =>
    Math.min(RETRY_INITIAL_DELAY_MS * 2 ** (failureCount - 1), RETRY_MAX_DELAY_MS);

const isConnectionFailure = ({ type }: DeviceConnectionStatus) =>
    type === 'connection-error' || type === 'pairing-canceled' || type === 'pairing-error';

// Only an idle device is known from its advertisements alone.
const isIdle = ({ connectionStatus: { type } }: Pick<BluetoothDevice, 'connectionStatus'>) =>
    type === 'disconnected' || type === 'connection-error';

const hasCompleteManufacturerData = ({ manufacturerData }: BluetoothDevice) =>
    manufacturerData.length >= MANUFACTURER_DATA_LENGTH;

// Whether the parsed manufacturer data differ, i.e. whether it is complete and its filter policy,
// which includes pairing mode. Device color and model do not change.
const hasManufacturerDataChanged = (previous: BluetoothDevice, next: BluetoothDevice) =>
    hasCompleteManufacturerData(previous) !== hasCompleteManufacturerData(next) ||
    previous.manufacturerData[0] !== next.manufacturerData[0];

/**
 * Nearby devices known from advertisements and connection statuses, including when they go stale
 * and when a device that failed to connect may be retried. Every change is published in order.
 */
export const createNearbyDevices = (deps: NearbyDevicesDeps): NearbyDevices => {
    let devices: BluetoothDevice[] = [];
    // Kept apart from the devices, which drop a device on a pairing failure.
    const retryBackoffs = new Map<DeviceId, { failureCount: number; retryAt: number }>();
    const completeManufacturerDataTimestamps = new Map<DeviceId, number>();
    // Bumped by every status change of a device. A subscriber to nearby devices can change the
    // status again before the previous status is published, e.g. by auto-connecting to the device.
    const statusRevisions = new Map<DeviceId, number>();
    // How a device that becomes idle is treated, set by the latest scan change: a running scan keeps
    // it, a suspended scan keeps it as stale and without a scan it is dropped, as for devices that
    // were idle when the scan changed, e.g. after a connection that was in flight fails.
    let idleDevicePolicy: 'keep' | 'markStale' | 'drop' = 'keep';

    const setDevices = (nextDevices: BluetoothDevice[]) => {
        devices = nextDevices;
        deps.onNearbyDevicesChange(devices);
    };

    const isRetryPending = (deviceId: DeviceId) => {
        const backoff = retryBackoffs.get(deviceId);

        return backoff !== undefined && Date.now() < backoff.retryAt;
    };

    const updateConnectionStatus = (event: DeviceConnectionStatusChangeEvent) => {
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
        const revision = (statusRevisions.get(deviceId) ?? 0) + 1;
        statusRevisions.set(deviceId, revision);
        // Publish the advertisement with the status first, so a synchronous subscriber never sees
        // the new status together with an outdated advertisement, e.g. from before pairing mode.
        if (
            connectionStatus.type === 'pairing-canceled' ||
            connectionStatus.type === 'pairing-error'
        ) {
            setDevices(devices.filter(device => device.id !== deviceId));
        } else if (isIdle({ connectionStatus }) && idleDevicePolicy === 'drop') {
            setDevices(devices.filter(device => device.id !== deviceId));
        } else {
            const isStale = isIdle({ connectionStatus }) && idleDevicePolicy === 'markStale';
            setDevices(
                devices.map(device =>
                    device.id === deviceId
                        ? {
                              ...device,
                              lastUpdatedTimestamp: Date.now(),
                              connectionStatus,
                              ...(isStale && { isStale }),
                          }
                        : device,
                ),
            );
        }
        // A status changed by a subscriber in the meantime is already published and stays current.
        if (statusRevisions.get(deviceId) !== revision) return;

        deps.onConnectionStatusChange(event);
    };

    const recordAdvertisement = (next: BluetoothDevice) => {
        const previous = devices.find(device => device.id === next.id);
        if (hasCompleteManufacturerData(next)) {
            completeManufacturerDataTimestamps.set(next.id, next.lastUpdatedTimestamp);
        }
        if (!previous) {
            // A device dropped after a failed pairing returns in error until its retry is due.
            if (isRetryPending(next.id)) next.connectionStatus = PENDING_RETRY_STATUS;
            setDevices([next, ...devices]);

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
        devices = devices.map(device => (device.id === next.id ? next : device));
        if (previous.connectionStatus.type === 'connection-error' && !isRetryPending(next.id)) {
            updateConnectionStatus({
                deviceId: next.id,
                connectionStatus: { type: 'disconnected' },
            });
        } else if (previous.isStale || hasManufacturerDataChanged(previous, next)) {
            deps.onNearbyDevicesChange(devices);
        }
    };

    // Without a running scan, nothing tells whether an idle device is still around. Dropping it
    // leaves only a fresh advertisement to make it nearby and connectable again, e.g. after a power
    // cycle, which clears the app's nearby devices.
    const dropIdleDevices = () => {
        idleDevicePolicy = 'drop';
        const remaining = devices.filter(device => !isIdle(device));
        if (remaining.length !== devices.length) setDevices(remaining);
    };

    // A suspended scan, e.g. in the background or behind a system dialog, keeps idle devices
    // visible, but only a fresh advertisement makes them connectable again.
    const markIdleDevicesStale = () => {
        // Devices forgotten before the scan stopped stay forgotten.
        if (idleDevicePolicy === 'keep') idleDevicePolicy = 'markStale';
        if (!devices.some(device => isIdle(device) && !device.isStale)) return;

        setDevices(devices.map(device => (isIdle(device) ? { ...device, isStale: true } : device)));
    };

    // A running scan tells whether an idle device is still around.
    const keepIdleDevices = () => {
        idleDevicePolicy = 'keep';
    };

    // Stale devices get the same time to advertise again after a scan starts as any other device.
    const removeStaleDevices = (scanStartedAt: number) => {
        const cutoff = Date.now() - STALE_DEVICE_TIMEOUT_MS;
        const remaining = devices.filter(
            device =>
                !isIdle(device) || Math.max(device.lastUpdatedTimestamp, scanStartedAt) > cutoff,
        );
        // A device that is gone once its retry is due starts over when it comes back.
        retryBackoffs.forEach((_, deviceId) => {
            if (!isRetryPending(deviceId) && !remaining.some(device => device.id === deviceId)) {
                retryBackoffs.delete(deviceId);
            }
        });
        if (remaining.length !== devices.length) setDevices(remaining);
    };

    // Removes a device that is no longer connected, so only a fresh advertisement shows it again.
    const removeDevice = (deviceId: DeviceId) => {
        setDevices(devices.filter(device => device.id !== deviceId));
    };

    return {
        updateConnectionStatus,
        recordAdvertisement,
        dropIdleDevices,
        markIdleDevicesStale,
        keepIdleDevices,
        removeStaleDevices,
        removeDevice,
    };
};
