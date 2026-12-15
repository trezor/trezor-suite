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
import {
    type BluetoothReadiness,
    isBluetoothReady,
    shouldForgetIdleDevices,
    shouldScan,
} from './shouldScan';
import { type BluetoothPermissionStatus } from './types';

type Unsubscribe = () => void;
export type PairingStatus = 'denied' | 'blocked' | 'enabled' | 'disabled' | 'location-disabled';
type PairingListener = (status: PairingStatus) => void;
export type ConnectionListener = (status: 'pairing-canceled' | 'pairing-error') => void;

export type BluetoothServiceDeps = DispatchDep & {
    getDiscovery: () => ReturnType<typeof selectBluetoothDiscovery>;
    isKnownDevice: IsKnownDevice;
    // A stale device has not advertised since its scan stopped, so it may be gone already.
    isStaleDevice: (id: BluetoothDeviceId) => boolean;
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
        | 'forgetIdleDevices'
        | 'connectDevice'
    >;
};

export type BluetoothService = {
    /**
     * Starts discovery and auto-connect for the app. Starting again while running only replaces
     * the listener; the earlier unsubscribe becomes a no-op and the latest one stops the service.
     */
    start: (listener: ConnectionListener) => Unsubscribe;
    /**
     * Registers the open pairing screen. The latest call wins: it replaces the listener, and the
     * unsubscribe of an earlier call becomes a no-op.
     */
    startPairing: (listener: PairingListener) => Unsubscribe;
    requestPermission: () => Promise<void>;
    removeKnownBluetoothDevice: (id: BluetoothDeviceId) => void;
    connect: (deviceId: BluetoothDeviceId) => Promise<void>;
};

export type BluetoothServiceDep = { bluetoothService: BluetoothService };

// A failed scan is retried after a delay that doubles with each consecutive failure, so that
// e.g. turning location services on from Android quick settings resumes scanning.
const SCAN_RETRY_INITIAL_DELAY_MS = 5_000;
const SCAN_RETRY_MAX_DELAY_MS = 60_000;

const getScanRetryDelay = (failedScanCount: number) =>
    Math.min(SCAN_RETRY_INITIAL_DELAY_MS * 2 ** (failedScanCount - 1), SCAN_RETRY_MAX_DELAY_MS);

const toBluetoothDevice = (device: TransportBluetoothDevice) => ({
    ...device,
    id: asBluetoothDeviceId(device.id),
    manufacturerData: parseManufacturerData(device.manufacturerData),
});

type PermissionQueryPhase = 'idle' | 'checking' | 'requesting';
type ScanPhase = 'stopped' | 'running' | 'failed';

type BluetoothServiceState = {
    isAppActive: boolean;
    permissionQueryPhase: PermissionQueryPhase;
    // Bumped by every permission query and by disposal; a result of an older query is stale.
    permissionQueryId: number;
    // The system dialog is shown automatically at most once per pairing visit.
    hasRequestedPermission: boolean;
    scanPhase: ScanPhase;
    // Bumped by every scan start and stop; an error from an older scan is stale.
    scanId: number;
    // Consecutive failures, reset once a scan receives an advertisement.
    failedScanCount: number;
    // Until location services are back, retries of the scan do not show the same alert again.
    hasShownLocationAlert: boolean;
    scanRetryTimer?: ReturnType<typeof setTimeout>;
    connectingDeviceIds: Set<BluetoothDeviceId>;
    // The session objects identify the latest start and startPairing calls.
    appSession?: { onConnection: ConnectionListener; stop: Unsubscribe };
    pairingSession?: { onPairingStatus: PairingListener };
    unsubscribeAdapter?: Unsubscribe;
};

export const createBluetoothService = (deps: BluetoothServiceDeps): BluetoothService => {
    const state: BluetoothServiceState = {
        isAppActive: false,
        permissionQueryPhase: 'idle',
        permissionQueryId: 0,
        hasRequestedPermission: false,
        scanPhase: 'stopped',
        scanId: 0,
        failedScanCount: 0,
        hasShownLocationAlert: false,
        connectingDeviceIds: new Set(),
    };

    const getReadiness = (): BluetoothReadiness => {
        const { permission, adapter } = deps.getDiscovery();

        return {
            isAppActive: state.isAppActive,
            isPermissionPending: state.permissionQueryPhase !== 'idle',
            hasPermission: permission === 'granted',
            isAdapterEnabled: adapter === 'enabled',
        };
    };

    const canConnect = () => isBluetoothReady(getReadiness());

    const connect = async (deviceId: BluetoothDeviceId) => {
        if (
            !canConnect() ||
            deps.isStaleDevice(deviceId) ||
            state.connectingDeviceIds.has(deviceId)
        ) {
            return;
        }

        // The manager emits "connecting" synchronously, which can re-enter the store listener.
        state.connectingDeviceIds.add(deviceId);
        try {
            await deps.bluetoothManager.connectDevice({ deviceId });
        } catch {
            // The manager reports expected failures as connection events, so this one is a bug.
            // The error itself is not logged, it can contain the device id.
            console.error('BluetoothService', 'Unexpected connection failure');
        } finally {
            state.connectingDeviceIds.delete(deviceId);
        }
    };

    const stopScan = (nextPhase: Exclude<ScanPhase, 'running'> = 'stopped') => {
        const wasRunning = state.scanPhase === 'running';
        state.scanPhase = nextPhase;
        if (!wasRunning) return;

        state.scanId++;
        void deps.bluetoothManager.stopDeviceScan();
    };

    const resetFailedScan = () => {
        clearTimeout(state.scanRetryTimer);
        state.scanRetryTimer = undefined;
        state.failedScanCount = 0;
        state.hasShownLocationAlert = false;
        if (state.scanPhase === 'failed') state.scanPhase = 'stopped';
    };

    const syncScan = () => {
        const conditions = {
            ...getReadiness(),
            isPairingActive: state.pairingSession !== undefined,
            hasKnownDevices: deps.getDiscovery().hasKnownDevices,
        };
        const isScanNeeded = shouldScan({
            ...conditions,
            hasScanFailed: state.scanPhase === 'failed',
        });
        if (!isScanNeeded) {
            // Before the scan stops, which would keep them as stale otherwise.
            if (shouldForgetIdleDevices(conditions)) deps.bluetoothManager.forgetIdleDevices();
            if (state.scanPhase === 'running') stopScan();

            return;
        }
        if (state.scanPhase === 'running') return;

        state.scanPhase = 'running';
        const scanId = ++state.scanId;
        void deps.bluetoothManager.startDeviceScan({
            isKnownDevice: deps.isKnownDevice,
            onScanSucceeded: () => {
                if (scanId !== state.scanId) return;

                state.failedScanCount = 0;
                state.hasShownLocationAlert = false;
            },
            onError: reason => {
                const isStaleScan = scanId !== state.scanId;
                if (isStaleScan) return;

                stopScan('failed');
                state.failedScanCount++;
                if (reason !== 'location-disabled') {
                    state.hasShownLocationAlert = false;
                } else if (state.pairingSession && !state.hasShownLocationAlert) {
                    state.hasShownLocationAlert = true;
                    state.pairingSession.onPairingStatus(reason);
                }
                state.scanRetryTimer = setTimeout(() => {
                    state.scanRetryTimer = undefined;
                    if (state.scanPhase === 'failed') state.scanPhase = 'stopped';
                    syncScan();
                }, getScanRetryDelay(state.failedScanCount));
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

    const notifyPairingStatus = () => {
        const onPairingStatus = state.pairingSession?.onPairingStatus;
        if (!onPairingStatus || !state.isAppActive || state.permissionQueryPhase !== 'idle') return;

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
            state.appSession?.onConnection(type);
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
                resetFailedScan();
                deps.dispatch(
                    bluetoothActions.adapterEventAction({
                        status: enabled ? 'enabled' : 'disabled',
                    }),
                );
                notifyPairingStatus();
            }),
        ];

        return () => {
            subscriptions.forEach(subscription => subscription.remove());
            deps.dispatch(bluetoothActions.adapterEventAction({ status: 'unknown' }));
        };
    };

    const detachAdapter = () => {
        state.unsubscribeAdapter?.();
        state.unsubscribeAdapter = undefined;
    };

    /** Resolves with the permission, or with undefined when a newer query or disposal superseded it. */
    const queryPermission = async (
        mode: 'check' | 'request',
    ): Promise<BluetoothPermissionStatus | undefined> => {
        // The system dialog itself can cause a foreground event before the request resolves.
        if (state.permissionQueryPhase === 'requesting') return undefined;

        const queryId = ++state.permissionQueryId;
        state.permissionQueryPhase = mode === 'request' ? 'requesting' : 'checking';
        if (mode === 'request') {
            state.hasRequestedPermission = true;
            deps.dispatch(updatePermissionStatus('requested'));
        }

        const permission = await deps.queryPermission(mode).catch(() => 'unavailable' as const);
        const isStaleQuery = queryId !== state.permissionQueryId;
        if (isStaleQuery) return undefined;

        state.permissionQueryPhase = 'idle';
        deps.dispatch(updatePermissionStatus(permission));
        if (permission === 'granted') {
            state.unsubscribeAdapter ??= subscribeAdapter();
        } else {
            detachAdapter();
        }

        return permission;
    };

    const shouldRequestPermission = () =>
        state.isAppActive &&
        state.permissionQueryPhase === 'idle' &&
        state.pairingSession !== undefined &&
        !state.hasRequestedPermission &&
        deps.getDiscovery().permission === 'denied';

    const requestPermission = async () => {
        const permission = await queryPermission('request');
        if (permission === undefined) return;

        notifyPairingStatus();
        syncDiscovery();
    };

    const checkPermission = async () => {
        const permission = await queryPermission('check');
        if (permission === undefined) return;

        if (shouldRequestPermission()) return requestPermission();

        notifyPairingStatus();
        syncDiscovery();
    };

    const startApp = (): Unsubscribe => {
        let previous = deps.getDiscovery();
        const unsubscribe = deps.subscribe(() => {
            const current = deps.getDiscovery();
            if (previous === current) return;

            previous = current;
            syncDiscovery();
        });
        const unsubscribeActivity = deps.observeAppActivity(async isAppActive => {
            if (state.isAppActive === isAppActive) return;

            state.isAppActive = isAppActive;
            if (isAppActive) {
                resetFailedScan();
                await checkPermission();
            } else {
                resetFailedScan();
                stopScan();
            }
        });

        return () => {
            unsubscribeActivity();
            unsubscribe();
            state.isAppActive = false;
            // Makes a permission query still in flight stale.
            state.permissionQueryId++;
            state.permissionQueryPhase = 'idle';
            resetFailedScan();
            stopScan();
            detachAdapter();
        };
    };

    const start: BluetoothService['start'] = onConnection => {
        const session = { onConnection, stop: state.appSession?.stop ?? startApp() };
        state.appSession = session;

        return () => {
            if (state.appSession !== session) return;

            state.appSession = undefined;
            session.stop();
        };
    };

    const startPairing: BluetoothService['startPairing'] = onPairingStatus => {
        const session = { onPairingStatus };
        state.pairingSession = session;
        // A screen that replaces the previous one right away, e.g. a remount, inherits its request.
        if (state.permissionQueryPhase !== 'requesting') state.hasRequestedPermission = false;
        resetFailedScan();
        if (shouldRequestPermission()) {
            void requestPermission();
        } else {
            notifyPairingStatus();
            syncScan();
        }

        return () => {
            if (state.pairingSession !== session) return;

            state.pairingSession = undefined;
            syncScan();
        };
    };

    const removeKnownBluetoothDevice = (id: BluetoothDeviceId) => {
        deps.dispatch(bluetoothActions.removeKnownDeviceAction({ id }));
    };

    return { start, startPairing, requestPermission, connect, removeKnownBluetoothDevice };
};

export const injectBluetoothService = (services: BluetoothServiceDep): BluetoothServiceDep => ({
    bluetoothService: services.bluetoothService,
});
