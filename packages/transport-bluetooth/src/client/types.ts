import type { Logger } from '@trezor/logger';
import type { TypedEmitter } from '@trezor/utils';

export interface TrezorBluetoothSettings {
    url: string;
    logger?: Logger;
    timeout?: number;
    writeWithResponse?: boolean;
    writeWithDelay?: boolean;
    headers?: Record<string, string>;
}

export type BluetoothInfo = {
    state: BluetoothAdapterState;
    api_version: string;
    build: string;
    adapter_info: string;
};

// see: ./src/server/device.rs
export interface BluetoothDevice {
    id: string;
    name: string;
    macAddress: string; // changes after pairing (linux), unknown on macos

    /**
     * Manufacturer Specific Data:
     *
     * Bytes:
     *      [0]: advertising type:
     *             0      - advertising with whitelist
     *             | 0x01 - without whitelist (pairing mode)
     *             | 0x02 - bond memory is full. cannot bond another device
     *             | 0x04 - device currently connected here or elsewhere
     *      [1]: device color
     *      [2]: device code (see MODEL_BLE_CODE)
     */
    data: number[]; // advertisement data bytes
    // when `data` was last advertised, 0 until the first advertisement.
    // only an advertisement refreshes it: a properties read returns the system cache, so `data` can be newer
    dataTimestamp: number;
    // when the device started to advertise: discovery, or the first advertisement after a silence
    advertisingSinceTimestamp: number;
    connected: boolean;
    connectionStatus: DeviceConnectionStatus;
    lastUpdatedTimestamp: number; // last known activity from the device (discovery, advertisements)
    paired?: boolean; // known (linux, windows), unknown (macos)
    rssi?: number; // signal strength
}

export type BluetoothAdapterState = 'enabled' | 'disabled' | 'permission-denied';

export type NotificationCharacteristic = 'read' | 'trezor-push-notification' | 'battery-level';

export interface NotificationEvent {
    adapter_state_changed: { state: BluetoothAdapterState };
    device_discovered: { id: string; devices: BluetoothDevice[] };
    device_updated: { id: string; devices: BluetoothDevice[] };
    device_connected: { id: string; devices: BluetoothDevice[] };
    device_connection_status: { device: BluetoothDevice };
    device_disconnected: { id: string; devices: BluetoothDevice[] };
    device_read: { id: string; characteristic: NotificationCharacteristic; data: number[] };
    open_bluetooth_settings: { id: string }; // see linux.rs/pair_with_timeout()
    device_removed: { id: string };
}

// IpcApi related types
// see: ./src/server/device.rs
export type DeviceConnectionStatus =
    | { type: 'disconnected' }
    | { type: 'pairing'; pin?: string }
    | { type: 'paired' }
    | { type: 'connecting' }
    | { type: 'connected' }
    | {
          type: 'pairing-error'; // This device cannot be paired ever again (new macAddress, new device)
          error: string;
      }
    | {
          type: 'connection-error'; // Out-of-range, offline, in the faraday cage, ...
          error: string;
      };

export type IpcSuccess<P> = P extends undefined ? { success: true } : { success: true; payload: P };
export type IpcFailure = { success: false; error: { message: string; code: string } };
export type IpcResponse<P = undefined> = IpcSuccess<P> | IpcFailure;

export interface BluetoothIpcEvents {
    'adapter-event': BluetoothAdapterState;
    'device-list-update': BluetoothDevice[];
    'device-update': BluetoothDevice;
    'open-bluetooth-settings': { id: string };
}

type TypedManagerEvents = TypedEmitter<BluetoothIpcEvents>;

export interface BluetoothIpcState {
    knownDevices: Pick<BluetoothDevice, 'id' | 'macAddress'>[];
}

export type ScanOwner = 'ui' | 'background';

export type BluetoothIpcApi = {
    init(state?: BluetoothIpcState): Promise<IpcResponse>;
    getInfo(): Promise<IpcResponse<BluetoothInfo>>;
    dispose(): Promise<IpcResponse>;
    startScan(owner: ScanOwner): Promise<IpcResponse>;
    stopScan(owner: ScanOwner): Promise<IpcResponse>;
    connectDevice(id: string): Promise<IpcResponse>;
    disconnectDevice(id: string): Promise<IpcResponse>;
    /**
     * Forget device by its Bluetooth Id. Supported only on Windows.
     */
    forgetDevice(id: string): Promise<IpcResponse>;
    on: TypedManagerEvents['on'];
    off: TypedManagerEvents['off'];
    removeAllListeners: TypedManagerEvents['removeAllListeners'];
};
