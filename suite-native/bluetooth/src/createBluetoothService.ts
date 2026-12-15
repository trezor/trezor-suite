import { bluetoothActions, parseManufacturerData } from '@suite-common/bluetooth';
import { type BluetoothDeviceId, asBluetoothDeviceId } from '@trezor/connect';
import { type DispatchDep } from '@trezor/redux-utils';
import {
    type BluetoothManager,
    type DeviceConnectionStatusChangeEvent,
    type IsKnownDevice,
    type BluetoothDevice as TransportBluetoothDevice,
} from '@trezor/transport-native-bluetooth';

import { updatePermissionStatus } from './bluetoothSlice';
import { type selectBluetoothDiscovery } from './selectors';
import { shouldScan } from './shouldScan';
import { type BluetoothPermissionStatus } from './types';

type Unsubscribe = () => void;
export type PairingStatus = 'denied' | 'blocked' | 'enabled' | 'disabled' | 'location-disabled';
type PairingListener = (status: PairingStatus) => void;
export type ConnectionListener = (status: 'pairing-canceled' | 'pairing-error') => void;

export type BluetoothServiceDeps = DispatchDep & {
    getDiscovery: () => ReturnType<typeof selectBluetoothDiscovery>;
    isKnownDevice: IsKnownDevice;
    subscribe: (listener: () => void) => Unsubscribe;
    observeAppActivity: (listener: (isActive: boolean) => Promise<void>) => Unsubscribe;
    queryPermission: (mode: 'check' | 'request') => Promise<BluetoothPermissionStatus>;
    reportDevicePaired: () => void;
    bluetoothManager: Pick<
        BluetoothManager,
        | 'onAdapterStatusChange'
        | 'onNearbyDevicesChange'
        | 'onDeviceConnectionStatusChange'
        | 'startDeviceScan'
        | 'stopDeviceScan'
        | 'connectDevice'
    >;
};

export type BluetoothService = {
    start: (listener: ConnectionListener) => Unsubscribe;
    startPairing: (listener: PairingListener) => Unsubscribe;
    requestPermission: () => Promise<void>;
    remove: (id: BluetoothDeviceId) => void;
    connect: (deviceId: BluetoothDeviceId) => Promise<void>;
};

export type BluetoothServiceDep = { bluetoothService: BluetoothService };

const toBluetoothDevice = (device: TransportBluetoothDevice) => ({
    ...device,
    id: asBluetoothDeviceId(device.id),
    manufacturerData: parseManufacturerData(device.manufacturerData),
});

export const createBluetoothService = (deps: BluetoothServiceDeps): BluetoothService => {
    let onPairingStatus: PairingListener | undefined;
    const connecting = new Set<BluetoothDeviceId>();
    let onConnection: ConnectionListener | undefined;
    let unsubscribeAdapter: Unsubscribe | undefined;
    let stopScan: Unsubscribe | undefined;
    let isActive = false;
    let hasScanFailed = false;
    let pendingPermission: { mode: 'check' | 'request' } | undefined;
    let hasRequestedPermission = false;

    const canConnect = () =>
        isActive &&
        !pendingPermission &&
        deps.getDiscovery().permission === 'granted' &&
        deps.getDiscovery().adapter === 'enabled';

    const connect = async (deviceId: BluetoothDeviceId) => {
        if (!canConnect() || connecting.has(deviceId)) return;

        // The manager emits "connecting" synchronously, which can re-enter the store listener.
        connecting.add(deviceId);
        try {
            await deps.bluetoothManager.connectDevice({ deviceId });
        } catch {
            // The transport reports errors and pairing cancellation through connection events.
        } finally {
            connecting.delete(deviceId);
        }
    };

    const syncScan = () => {
        const { permission, adapter, hasKnownDevices } = deps.getDiscovery();
        const isScanNeeded = shouldScan({
            isAppActive: isActive,
            isPermissionPending: pendingPermission !== undefined,
            hasPermission: permission === 'granted',
            isAdapterEnabled: adapter === 'enabled',
            hasScanFailed,
            isPairingActive: onPairingStatus !== undefined,
            hasKnownDevices,
        });
        if (!isScanNeeded) {
            stopScan?.();

            return;
        }
        if (stopScan) return;

        const stop = () => {
            stopScan = undefined;
            void deps.bluetoothManager.stopDeviceScan();
        };
        stopScan = stop;
        void deps.bluetoothManager.startDeviceScan({
            isKnownDevice: deps.isKnownDevice,
            onError: reason => {
                if (stopScan !== stop) return;

                hasScanFailed = true;
                stop();
                if (reason === 'location-disabled') onPairingStatus?.(reason);
            },
        });
    };

    const syncDiscovery = () => {
        syncScan();
        if (!canConnect()) return;

        deps.getDiscovery().connectableDevices.forEach(device => {
            void connect(device.id);
        });
    };

    const updatePairingScreen = () => {
        if (!onPairingStatus || !isActive || pendingPermission) return;

        const { permission, adapter } = deps.getDiscovery();
        if (permission === 'denied' || permission === 'blocked') {
            onPairingStatus(permission);
        } else if (permission === 'granted' && (adapter === 'enabled' || adapter === 'disabled')) {
            onPairingStatus(adapter);
        }
    };

    const handleConnection = ({
        deviceId,
        connectionStatus,
    }: DeviceConnectionStatusChangeEvent) => {
        deps.dispatch(
            bluetoothActions.updateDeviceConnectionStatus({
                deviceId: asBluetoothDeviceId(deviceId),
                connectionStatus,
            }),
        );
        const { type } = connectionStatus;
        if (type === 'connected' || type === 'paired') {
            deps.reportDevicePaired();
        } else if (type === 'pairing-canceled' || type === 'pairing-error') {
            onConnection?.(type);
        }
    };

    const subscribeAdapter = () => {
        const subscriptions = [
            deps.bluetoothManager.onNearbyDevicesChange(devices => {
                deps.dispatch(
                    bluetoothActions.nearbyDevicesUpdateAction({
                        nearbyDevices: devices.map(toBluetoothDevice),
                    }),
                );
            }),
            deps.bluetoothManager.onDeviceConnectionStatusChange(handleConnection),
            deps.bluetoothManager.onAdapterStatusChange(enabled => {
                hasScanFailed = false;
                deps.dispatch(
                    bluetoothActions.adapterEventAction({
                        status: enabled ? 'enabled' : 'disabled',
                    }),
                );
                updatePairingScreen();
            }),
        ];

        return () => {
            subscriptions.forEach(subscription => subscription.remove());
            deps.dispatch(bluetoothActions.adapterEventAction({ status: 'unknown' }));
        };
    };

    const shouldRequestPermission = () =>
        isActive &&
        !pendingPermission &&
        onPairingStatus !== undefined &&
        !hasRequestedPermission &&
        deps.getDiscovery().permission === 'denied';

    const refreshPermission = async (mode: 'check' | 'request'): Promise<void> => {
        // The system dialog itself can cause a foreground event before the request resolves.
        if (pendingPermission?.mode === 'request') return;

        const query = { mode };
        pendingPermission = query;
        if (mode === 'request') {
            hasRequestedPermission = true;
            deps.dispatch(updatePermissionStatus('requested'));
        }

        const permission = await deps.queryPermission(mode).catch(() => 'unavailable' as const);
        if (query !== pendingPermission) return;

        pendingPermission = undefined;
        deps.dispatch(updatePermissionStatus(permission));
        if (permission === 'granted') {
            unsubscribeAdapter ??= subscribeAdapter();
        } else {
            unsubscribeAdapter?.();
            unsubscribeAdapter = undefined;
        }
        if (shouldRequestPermission()) return refreshPermission('request');

        updatePairingScreen();
        syncDiscovery();
    };

    const requestPermission = () => refreshPermission('request');

    const start: BluetoothService['start'] = listener => {
        onConnection = listener;
        let previous = deps.getDiscovery();
        const unsubscribe = deps.subscribe(() => {
            const current = deps.getDiscovery();
            if (previous === current) return;

            previous = current;
            syncDiscovery();
        });
        const unsubscribeActivity = deps.observeAppActivity(async active => {
            if (isActive === active) return;

            isActive = active;
            if (active) {
                hasScanFailed = false;
                await refreshPermission('check');
            } else {
                stopScan?.();
            }
        });

        return () => {
            unsubscribeActivity();
            unsubscribe();
            isActive = false;
            pendingPermission = undefined;
            onConnection = undefined;
            stopScan?.();
            unsubscribeAdapter?.();
            unsubscribeAdapter = undefined;
        };
    };

    const startPairing: BluetoothService['startPairing'] = listener => {
        onPairingStatus = listener;
        hasScanFailed = false;
        if (shouldRequestPermission()) {
            void requestPermission();
        } else {
            updatePairingScreen();
            syncScan();
        }

        return () => {
            if (onPairingStatus !== listener) return;

            onPairingStatus = undefined;
            hasRequestedPermission = false;
            syncScan();
        };
    };

    const remove = (id: BluetoothDeviceId) => {
        deps.dispatch(bluetoothActions.removeKnownDeviceAction({ id }));
    };

    return { start, startPairing, requestPermission, connect, remove };
};

export const injectBluetoothService = (services: BluetoothServiceDep): BluetoothServiceDep => ({
    bluetoothService: services.bluetoothService,
});
