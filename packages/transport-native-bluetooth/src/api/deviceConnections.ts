import {
    BleError,
    BleErrorCode,
    type BleManager,
    type Characteristic,
    type Device,
    type DeviceId,
    type Subscription,
} from 'react-native-ble-plx';

import { readMessageBuffer } from '@trezor/transport-common';

import {
    discoverCharacteristics,
    findAndConnectDevice,
    monitorCharacteristic,
    verifyConnection,
} from './bluetoothConnection';
import { errorLog } from './errorLog';
import { type DeviceConnectionStatusChangeEvent } from './types';
import { base64ToByteArray } from './utils';

type DeviceConnectionsDeps = {
    getBleManager: () => Pick<
        BleManager,
        'devices' | 'connectedDevices' | 'connectToDevice' | 'onDeviceDisconnected'
    >;
    updateConnectionStatus: (event: DeviceConnectionStatusChangeEvent) => void;
    // A connection was lost, as opposed to failing, which reports its status instead.
    onDisconnected: (deviceId: DeviceId) => void;
    onPushNotification: (deviceId: DeviceId, data: number[]) => void;
    onBatteryLevelChange: (deviceId: DeviceId, data: number[]) => void;
};

export type DeviceConnections = {
    connectDevice: (params: { deviceId: DeviceId; timeoutMs?: number }) => Promise<void>;
    isDeviceConnected: (deviceId: DeviceId) => boolean;
    getConnectedDeviceIds: () => DeviceId[];
    read: ReturnType<typeof readMessageBuffer>['read'];
    cancelRead: (deviceId: DeviceId) => void;
    write: (deviceId: DeviceId, message: Buffer) => Promise<void>;
};

type Connection = {
    write: Characteristic;
    // Characteristic monitors and the disconnection listener.
    subscriptions: Subscription[];
};

const EXPECTED_MONITOR_ERROR_CODES: BleErrorCode[] = [
    BleErrorCode.OperationCancelled,
    BleErrorCode.DeviceDisconnected,
];

// CBError.Code.peerRemovedPairingInformation is missing from ble-plx's iOS enum.
const PEER_REMOVED_PAIRING_INFORMATION: number = 14;

const CONNECTION_FAILED_STATUS = { type: 'connection-error', error: 'Connection failed' } as const;

const cancelConnection = (device: Device) =>
    device.cancelConnection().catch(() => errorLog('Failed to cancel connection'));

/** Connections to devices, from connecting through reading and writing to releasing them. */
export const createDeviceConnections = (deps: DeviceConnectionsDeps): DeviceConnections => {
    const readBuffer = readMessageBuffer();
    const connectedDevices = new Map<DeviceId, Connection>();

    // Releases a connection unless it was released or replaced already. ble-plx removes monitors
    // and listeners asynchronously, so their late callbacks must check the connection first.
    const releaseConnection = (deviceId: DeviceId, connection: Connection) => {
        if (connectedDevices.get(deviceId) !== connection) return false;

        connectedDevices.delete(deviceId);
        connection.subscriptions.forEach(subscription => subscription.remove());
        readBuffer.cancelRead(deviceId);

        return true;
    };

    // Registers the monitors and the disconnection listener of an established connection. They
    // are pushed one by one, so a failure releases the subscriptions registered before it.
    const subscribeConnection = (
        device: Device,
        deviceId: DeviceId,
        connection: Connection,
        characteristics: Record<'notify' | 'push' | 'battery', Characteristic>,
    ) => {
        const isCurrentConnection = () => connectedDevices.get(deviceId) === connection;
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
            void cancelConnection(device);
            deps.updateConnectionStatus({ deviceId, connectionStatus: CONNECTION_FAILED_STATUS });
        };
        // A late value of a released or replaced connection must not reach the new one.
        const monitor = (characteristic: Characteristic, onValue: (value: string) => void) =>
            connection.subscriptions.push(
                monitorCharacteristic(
                    characteristic,
                    value => {
                        if (isCurrentConnection()) onValue(value);
                    },
                    handleMonitorError,
                ),
            );
        monitor(characteristics.notify, value =>
            readBuffer.onMessage(deviceId, Buffer.from(value, 'base64')),
        );
        monitor(characteristics.push, value =>
            deps.onPushNotification(deviceId, base64ToByteArray(value)),
        );
        monitor(characteristics.battery, value =>
            deps.onBatteryLevelChange(deviceId, base64ToByteArray(value)),
        );
        connection.subscriptions.push(
            deps.getBleManager().onDeviceDisconnected(device.id, error => {
                if (!releaseConnection(deviceId, connection)) return;

                if (error) errorLog('Device disconnected error', error);
                deps.onDisconnected(deviceId);
            }),
        );
    };

    const connectDevice: DeviceConnections['connectDevice'] = async ({
        deviceId,
        timeoutMs = 5_000,
    }) => {
        deps.updateConnectionStatus({ deviceId, connectionStatus: { type: 'connecting' } });
        let device: Device | undefined;
        const subscriptions: Subscription[] = [];
        try {
            device = await findAndConnectDevice(deps.getBleManager(), deviceId, timeoutMs);
            const { write, ...characteristics } = await discoverCharacteristics(device);

            try {
                await verifyConnection(write, () =>
                    deps.updateConnectionStatus({
                        deviceId,
                        connectionStatus: { type: 'pairing' },
                    }),
                );
            } catch {
                deps.updateConnectionStatus({
                    deviceId,
                    connectionStatus: { type: 'pairing-canceled' },
                });
                // Rejecting the pairing on the host can leave the connection open.
                await cancelConnection(device);

                return;
            }

            const connection: Connection = { write, subscriptions };
            subscribeConnection(device, deviceId, connection, characteristics);
            connectedDevices
                .get(deviceId)
                ?.subscriptions.forEach(subscription => subscription.remove());
            connectedDevices.set(deviceId, connection);
            deps.updateConnectionStatus({ deviceId, connectionStatus: { type: 'connected' } });
        } catch (error) {
            errorLog('Error connecting to device', error);
            // Release a connection that is open but unusable before anyone can retry it.
            subscriptions.forEach(subscription => subscription.remove());
            if (device) await cancelConnection(device);
            const wasPairingRemoved =
                error instanceof BleError &&
                (error.iosErrorCode === PEER_REMOVED_PAIRING_INFORMATION ||
                    error.reason === 'Peer removed pairing information');
            deps.updateConnectionStatus({
                deviceId,
                connectionStatus: wasPairingRemoved
                    ? { type: 'pairing-error', error: 'Peer removed pairing information' }
                    : CONNECTION_FAILED_STATUS,
            });
        }
    };

    const read: DeviceConnections['read'] = (deviceId, signal) => {
        if (!connectedDevices.has(deviceId)) throw new Error('Device disconnected or not found.');

        return readBuffer.read(deviceId, signal);
    };

    const write: DeviceConnections['write'] = async (deviceId, message) => {
        const connection = connectedDevices.get(deviceId);
        if (!connection) throw new Error('Device not found for writing');

        try {
            await connection.write.writeWithoutResponse(message.toString('base64'));
        } catch (error) {
            errorLog('Write failed', error);
        }
    };

    return {
        connectDevice,
        isDeviceConnected: deviceId => connectedDevices.has(deviceId),
        getConnectedDeviceIds: () => Array.from(connectedDevices.keys()),
        read,
        cancelRead: readBuffer.cancelRead,
        write,
    };
};
