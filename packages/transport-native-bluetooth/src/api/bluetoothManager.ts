import {
    BleError,
    BleErrorCode,
    BleManager,
    type Characteristic,
    type ConnectionOptions,
    type Device,
    type DeviceId,
    LogLevel,
    type Subscription,
} from 'react-native-ble-plx';

import { EventEmitter } from 'events';

import { readMessageBuffer } from '@trezor/transport-common';
import type { TimerId } from '@trezor/type-utils';

import { BatteryService, TrezorService } from './constants';
import {
    type BluetoothDevice,
    type DeviceBatteryLevelChangeEvent,
    type DeviceConnectionStatusChangeEvent,
    type DevicePushNotificationEvent,
    type IsKnownDevice,
} from './types';
import { base64ToByteArray, isRelevantScannedDevice, toBluetoothDevice } from './utils';

type BleDeviceWithMetadata = {
    bleDevice: Device;
    writeCharacteristic: Characteristic;
};

type ConnectDeviceParams = {
    deviceId: DeviceId;
    timeoutMs?: number;
};

type StartDeviceScanParams = {
    isKnownDevice: IsKnownDevice;
    onError: (reason: 'location-disabled' | 'scan-failed') => void;
};

const eventNames = {
    nearbyDevicesChange: 'nearbyDevicesChange',
    deviceConnectionStatusChange: 'deviceConnectionStatusChange',
    devicePushNotification: 'devicePushNotification',
    deviceBatteryLevelChange: 'deviceBatteryLevelChange',
} as const;

// CBError.Code.peerRemovedPairingInformation is missing from ble-plx's iOS enum.
const PEER_REMOVED_PAIRING_INFORMATION: number = 14;

const DEBUG_LOGS = false;

const debugLog = (...args: any[]) => {
    if (DEBUG_LOGS) {
        // eslint-disable-next-line no-console
        console.log('BluetoothManager', ...args);
    }
};

const errorLog = (message: string, error?: unknown) => {
    // Native error messages can include device identifiers.
    if (error instanceof BleError && typeof error.errorCode === 'number') {
        console.error('BluetoothManager', message, error.errorCode);
    } else {
        console.error('BluetoothManager', message);
    }
};

export class BluetoothManager {
    private bleManager: BleManager | null = null;
    private eventEmitter: EventEmitter = new EventEmitter();
    private scanQueue: Promise<void> = Promise.resolve();
    private nearbyDevices: BluetoothDevice[] = [];
    private nearbyDevicesRemovalId: TimerId | null = null;
    private connectedDevices: Record<DeviceId, BleDeviceWithMetadata> = {};
    private readBuffer = readMessageBuffer();

    private getBleManager() {
        // this ensures that Bluetooth permission is not auto-requested at iOS app startup
        if (this.bleManager === null) {
            this.bleManager = new BleManager();
            this.bleManager.setLogLevel(LogLevel.Verbose);
        }

        return this.bleManager;
    }

    public onAdapterStatusChange = (listener: (enabled: boolean) => void): Subscription =>
        this.getBleManager().onStateChange(state => listener(state === 'PoweredOn'), true);

    public onNearbyDevicesChange = (
        listener: (nearbyDevices: BluetoothDevice[]) => void,
    ): Subscription => this.subscribeTo(eventNames.nearbyDevicesChange, listener);

    public onDeviceConnectionStatusChange = (
        listener: (event: DeviceConnectionStatusChangeEvent) => void,
    ): Subscription => this.subscribeTo(eventNames.deviceConnectionStatusChange, listener);

    public onDevicePushNotification = (
        listener: (event: DevicePushNotificationEvent) => void,
    ): Subscription => this.subscribeTo(eventNames.devicePushNotification, listener);

    public onDeviceBatteryLevelChange = (
        listener: (event: DeviceBatteryLevelChangeEvent) => void,
    ): Subscription => this.subscribeTo(eventNames.deviceBatteryLevelChange, listener);

    private subscribeTo = (eventName: keyof typeof eventNames, listener: (arg: any) => void) => {
        this.eventEmitter.on(eventName, listener);

        return {
            remove: () => this.eventEmitter.off(eventName, listener),
        };
    };

    private emitNearbyDevicesChange = () => {
        this.eventEmitter.emit(eventNames.nearbyDevicesChange, this.nearbyDevices);
    };

    private updateDeviceConnectionStatusChange = (event: DeviceConnectionStatusChangeEvent) => {
        const { deviceId, connectionStatus } = event;
        if (
            connectionStatus.type === 'pairing-canceled' ||
            connectionStatus.type === 'pairing-error'
        ) {
            // If pairing is canceled or fails, the device vanishes and is no longer connectable.
            this.nearbyDevices = this.nearbyDevices.filter(d => d.id !== deviceId);
        } else {
            this.nearbyDevices = this.nearbyDevices.map(d =>
                d.id === deviceId
                    ? { ...d, lastUpdatedTimestamp: Date.now(), connectionStatus }
                    : d,
            );
        }
        this.eventEmitter.emit(eventNames.deviceConnectionStatusChange, event);
        this.emitNearbyDevicesChange();
    };

    private emitDevicePushNotification = (event: DevicePushNotificationEvent) => {
        this.eventEmitter.emit(eventNames.devicePushNotification, event);
    };

    private emitDeviceBatteryLevelChange = (event: DeviceBatteryLevelChangeEvent) => {
        this.eventEmitter.emit(eventNames.deviceBatteryLevelChange, event);
    };

    public startDeviceScan = ({ isKnownDevice, onError }: StartDeviceScanParams) => {
        const handleScanError = (error: unknown) => {
            errorLog('Scan error', error);
            onError(
                error instanceof BleError &&
                    error.errorCode === BleErrorCode.LocationServicesDisabled
                    ? 'location-disabled'
                    : 'scan-failed',
            );
        };
        const scanListener = (error: BleError | null, scannedDevice: Device | null) => {
            if (error) {
                handleScanError(error);

                return;
            }
            if (scannedDevice && isRelevantScannedDevice(scannedDevice, isKnownDevice)) {
                debugLog(`Scanned device ${scannedDevice}`);
                const nearbyDevice = toBluetoothDevice(scannedDevice);
                const nearbyDeviceIndex = this.nearbyDevices.findIndex(
                    d => d.id === nearbyDevice.id,
                );
                if (nearbyDeviceIndex >= 0) {
                    // @ts-expect-error: indexing with noUncheckedIndexedAccess
                    const oldNearbyDevice: BluetoothDevice = this.nearbyDevices[nearbyDeviceIndex];
                    nearbyDevice.connectionStatus = oldNearbyDevice.connectionStatus;
                    this.nearbyDevices[nearbyDeviceIndex] = nearbyDevice;
                    if (nearbyDevice.manufacturerData[0] !== oldNearbyDevice.manufacturerData[0]) {
                        this.emitNearbyDevicesChange();
                    }
                } else {
                    this.nearbyDevices.unshift(nearbyDevice);
                    this.emitNearbyDevicesChange();
                }
            }
        };

        return this.enqueueScanOperation(async () => {
            // Stopping potentially ongoing scan ensures previous event listener is properly removed.
            await this.getBleManager().stopDeviceScan();
            await this.getBleManager().startDeviceScan(
                null, // new firmware versions don't advertise service UUIDs unless in pairing mode
                { allowDuplicates: true }, // ensures we get frequent scan updates even on iOS
                scanListener,
            );
            this.startStaleNearbyDevicesRemoval();
        }).catch(handleScanError);
    };

    public stopDeviceScan = () =>
        this.enqueueScanOperation(async () => {
            this.stopStaleNearbyDevicesRemoval();
            await this.getBleManager().stopDeviceScan();
        }).catch(() => errorLog('Failed to stop scan'));

    // Callers stop and restart the scan without awaiting (e.g. on app state changes), but the
    // Android scanner rejects a new scan while the previous one is still stopping. Serializing
    // the operations here keeps a quick stop+start from failing the restart.
    private enqueueScanOperation = (operation: () => Promise<void>): Promise<void> => {
        this.scanQueue = this.scanQueue.then(operation, operation);

        return this.scanQueue;
    };

    private startStaleNearbyDevicesRemoval = () => {
        if (!this.nearbyDevicesRemovalId) {
            this.removeStaleNearbyDevices();
        }
    };

    private stopStaleNearbyDevicesRemoval = () => {
        if (this.nearbyDevicesRemovalId) {
            clearTimeout(this.nearbyDevicesRemovalId);
            this.nearbyDevicesRemovalId = null;
        }
    };

    private removeStaleNearbyDevices = () => {
        debugLog('Removing stale nearby devices');
        this.nearbyDevicesRemovalId = setTimeout(this.removeStaleNearbyDevices, 1000);

        if (this.nearbyDevices.length === 0) {
            return;
        }

        // Since we get frequent scan updates, we can filter disconnected devices quite aggressively.
        const disconnectedCutoffTimestamp = Date.now() - 3_000;
        const filteredNearbyDevices = this.nearbyDevices.filter(
            ({ lastUpdatedTimestamp, connectionStatus: { type: status } }) =>
                (status !== 'disconnected' && status !== 'connection-error') ||
                lastUpdatedTimestamp > disconnectedCutoffTimestamp,
        );
        if (filteredNearbyDevices.length !== this.nearbyDevices.length) {
            this.nearbyDevices = filteredNearbyDevices;
            this.emitNearbyDevicesChange();
        }
    };

    public isDeviceConnected = (deviceId: DeviceId): boolean =>
        this.connectedDevices[deviceId] !== undefined;

    public getConnectedDeviceIds = () => Object.keys(this.connectedDevices);

    public connectDevice = async ({
        deviceId,
        timeoutMs = 5_000,
    }: ConnectDeviceParams): Promise<void> => {
        this.updateDeviceConnectionStatusChange({
            deviceId,
            connectionStatus: { type: 'connecting' },
        });

        try {
            const device = await this.findAndConnectDevice(deviceId, timeoutMs);
            const isPaired = await this.discoverAndTestCharacteristics(device);
            if (!isPaired) return;

            this.getBleManager().onDeviceDisconnected(device.id, this.handleDeviceDisconnected);
            this.updateDeviceConnectionStatusChange({
                deviceId,
                connectionStatus: { type: 'connected' },
            });
        } catch (error) {
            errorLog('Error connecting to device', error);
            const wasPairingRemoved =
                error instanceof BleError &&
                (error.iosErrorCode === PEER_REMOVED_PAIRING_INFORMATION ||
                    error.reason === 'Peer removed pairing information');
            this.updateDeviceConnectionStatusChange({
                deviceId,
                connectionStatus: wasPairingRemoved
                    ? { type: 'pairing-error', error: 'Peer removed pairing information' }
                    : { type: 'connection-error', error: 'Connection failed' },
            });
        }
    };

    private findAndConnectDevice = async (
        deviceId: DeviceId,
        timeoutMs: number,
    ): Promise<Device> => {
        const manager = this.getBleManager();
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
            if (
                error instanceof BleError &&
                error.errorCode === BleErrorCode.DeviceMTUChangeFailed
            ) {
                return connect();
            }

            throw error;
        }
    };

    private discoverAndTestCharacteristics = async (device: Device) => {
        await device.discoverAllServicesAndCharacteristics();

        const trezorCharacteristics = await device.characteristicsForService(TrezorService.uuid);
        const batteryCharacteristics = await device.characteristicsForService(BatteryService.uuid);

        let writeCharacteristic: Characteristic | undefined;
        let notifyCharacteristic: Characteristic | undefined;
        let pushCharacteristic: Characteristic | undefined;
        let batteryCharacteristic: Characteristic | undefined;

        for (const characteristic of trezorCharacteristics) {
            if (characteristic.uuid === TrezorService.characteristics.writeUuid) {
                debugLog('Found write characteristic', characteristic.uuid);
                writeCharacteristic = characteristic;
            } else if (characteristic.uuid === TrezorService.characteristics.notifyUuid) {
                debugLog('Found notify characteristic', characteristic.uuid);
                notifyCharacteristic = characteristic;
            } else if (characteristic.uuid === TrezorService.characteristics.pushUuid) {
                debugLog('Found push characteristic', characteristic.uuid);
                pushCharacteristic = characteristic;
            }
        }
        for (const characteristic of batteryCharacteristics) {
            if (characteristic.uuid === BatteryService.characteristics.batteryLevelUuid) {
                debugLog('Found battery characteristic', characteristic.uuid);
                batteryCharacteristic = characteristic;
            }
        }

        if (!writeCharacteristic) {
            throw new Error('Write characteristic not found.');
        }
        if (!notifyCharacteristic) {
            throw new Error('Notify characteristic not found.');
        }
        if (!pushCharacteristic) {
            throw new Error('Push characteristic not found.');
        }
        if (!batteryCharacteristic) {
            throw new Error('Battery characteristic not found.');
        }

        try {
            await this.attemptToWriteAfterConnect(device, writeCharacteristic);
        } catch {
            debugLog(`Device ${device.id} pairing canceled`);
            this.updateDeviceConnectionStatusChange({
                deviceId: device.id,
                connectionStatus: { type: 'pairing-canceled' },
            });
            // If a pairing request is first accepted on the device but later rejected on the host,
            // the bluetooth connection might stay open, and thus we have to cancel it explicitly.
            await device.cancelConnection().catch(() => errorLog('Failed to cancel connection'));

            return false;
        }

        this.monitorCharacteristic(notifyCharacteristic, 'notify', (value: string) => {
            this.readBuffer.onMessage(device.id, Buffer.from(value, 'base64'));
        });
        this.monitorCharacteristic(pushCharacteristic, 'push', (value: string) => {
            this.emitDevicePushNotification({
                deviceId: device.id,
                data: base64ToByteArray(value),
            });
        });
        this.monitorCharacteristic(batteryCharacteristic, 'battery', (value: string) => {
            this.emitDeviceBatteryLevelChange({
                deviceId: device.id,
                data: base64ToByteArray(value),
            });
        });

        debugLog(`Adding device ${device.id} to connected devices`);
        this.connectedDevices[device.id] = {
            bleDevice: device,
            writeCharacteristic,
        };

        return true;
    };

    private attemptToWriteAfterConnect = async (
        device: Device,
        writeCharacteristic: Characteristic,
    ) => {
        const timeoutId = setTimeout(() => {
            // If we don't receive the write response in time, assume there is pairing in progress.
            this.updateDeviceConnectionStatusChange({
                deviceId: device.id,
                connectionStatus: { type: 'pairing' },
            });
        }, 500);

        try {
            await writeCharacteristic.writeWithResponse(
                Buffer.from('Proof of connection').toString('base64'),
            );
        } finally {
            clearTimeout(timeoutId);
        }
    };

    private monitorCharacteristic = (
        characteristicToMonitor: Characteristic,
        name: 'notify' | 'push' | 'battery',
        callback: (value: string) => void,
    ) =>
        characteristicToMonitor.monitor((error, characteristic) => {
            if (error) {
                debugLog(`Error monitoring ${name} characteristic:`, error);
            } else if (characteristic) {
                const { deviceID, value } = characteristic;
                debugLog(`Received ${name} characteristic data:`, value);
                if (value) {
                    debugLog(`Processing message for device ${deviceID}:`, value);
                    callback(value);
                }
            }
        });

    public disconnectDevice = ({ deviceId }: { deviceId: DeviceId }) => {
        debugLog(`Disconnecting device ${deviceId}`);

        const device = this.connectedDevices[deviceId];
        if (device) {
            return device.bleDevice.cancelConnection();
        }
    };

    private handleDeviceDisconnected = (error: BleError | null, device: Device | null) => {
        if (error) {
            errorLog('Device disconnected error', error);
        }
        if (device) {
            debugLog(`Device ${device.id} disconnected`);
            this.readBuffer.cancelRead(device.id);
            this.nearbyDevices = this.nearbyDevices.filter(d => d.id !== device.id);
            delete this.connectedDevices[device.id];

            this.emitNearbyDevicesChange();
            this.updateDeviceConnectionStatusChange({
                deviceId: device.id,
                connectionStatus: { type: 'disconnected' },
            });
        }
    };

    public read = (deviceId: DeviceId, signal?: AbortSignal) => {
        debugLog('Reading from', deviceId);

        const device = this.connectedDevices[deviceId];
        if (!device) {
            throw new Error('Device disconnected or not found.');
        }

        return this.readBuffer.read(deviceId, signal);
    };

    public cancelRead = (deviceId: DeviceId) => {
        this.readBuffer.cancelRead(deviceId);
    };

    public write = async (deviceId: DeviceId, message: Buffer) => {
        const device = this.connectedDevices[deviceId];
        if (!device) {
            throw new Error(`Device ${deviceId} not found for writing`);
        }

        debugLog('Writing to', deviceId, message);
        try {
            await device.writeCharacteristic.writeWithoutResponse(message.toString('base64'));
            debugLog('Write successful');
        } catch (error) {
            errorLog('Write failed', error);
        }
    };
}
