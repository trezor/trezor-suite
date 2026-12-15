import { bluetoothActions, parseManufacturerData } from '@suite-common/bluetooth';
import { createLightStore, waitFor } from '@suite-native/test-utils-store';
import { asBluetoothDeviceId } from '@trezor/connect';
import { createMockDeps, mock } from '@trezor/dependency-injection';
import { mockActionType } from '@trezor/redux-utils/mocks';
import { type BluetoothDevice as TransportBluetoothDevice } from '@trezor/transport-native-bluetooth';

import { prepareBluetoothReducer } from './bluetoothSlice';
import { type BluetoothServiceDeps, createBluetoothService } from './createBluetoothService';
import {
    selectBluetoothDiscovery,
    selectIsKnownBluetoothDeviceById,
    selectIsStaleNearbyBluetoothDevice,
} from './selectors';
import { type BluetoothDevice, type BluetoothPermissionStatus } from './types';

const nearby: TransportBluetoothDevice = {
    id: 'nearby',
    name: 'Trezor',
    connectionStatus: { type: 'disconnected' },
    manufacturerData: [0, 0, 6],
    lastUpdatedTimestamp: 1,
};
const known: BluetoothDevice = {
    ...nearby,
    id: asBluetoothDeviceId(nearby.id),
    manufacturerData: parseManufacturerData(nearby.manufacturerData),
};

const setup = (permission: BluetoothPermissionStatus = 'granted') => {
    const store = createLightStore({
        reducer: {
            bluetooth: prepareBluetoothReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
            }),
        },
    });
    const remove = mock<() => void>();
    const subscribe = () => ({ remove });
    const deps = createMockDeps<BluetoothServiceDeps>({
        dispatch: store.dispatch,
        getDiscovery: () => selectBluetoothDiscovery(store.getState()),
        isKnownDevice: id => selectIsKnownBluetoothDeviceById(store.getState(), id),
        isStaleDevice: id => selectIsStaleNearbyBluetoothDevice(store.getState(), id),
        subscribe: store.subscribe,
        observeAppActivity: () => remove,
        queryPermission: () => Promise.resolve(permission),
        reportDevicePaired: () => undefined,
        bluetoothManager: {
            onAdapterStatusChange: subscribe,
            onNearbyDevicesChange: subscribe,
            onDeviceConnectionStatusChange: subscribe,
            startDeviceScan: () => Promise.resolve(),
            stopDeviceScan: () => Promise.resolve(),
            forgetIdleDevices: () => undefined,
            connectDevice: () => Promise.resolve(),
        },
    });
    const service = createBluetoothService(deps);
    const onConnection = mock<() => void>();
    const dispose = service.start(onConnection);
    const activity = deps.observeAppActivity.mock.calls[0]![0];
    const manager = deps.bluetoothManager;
    const setKnownDevices = (knownDevices: BluetoothDevice[]) =>
        store.dispatch(bluetoothActions.knownDevicesUpdateAction({ knownDevices }));
    const powerOn = async () => {
        await activity(true);
        manager.onAdapterStatusChange.mock.calls[0]![0](true);
    };

    return {
        service,
        store,
        manager,
        deps,
        activity,
        powerOn,
        setKnownDevices,
        onConnection,
        dispose,
        remove,
    };
};

describe(createBluetoothService.name, () => {
    afterEach(() => {
        jest.useRealTimers();
    });

    it('keeps scanning for known devices after leaving pairing without restarting', async () => {
        const { service, manager, powerOn, setKnownDevices, dispose } = setup();
        await powerOn();
        expect(manager.startDeviceScan).not.toHaveBeenCalled();

        const leaveSearch = service.startPairing(mock());
        const scan = manager.startDeviceScan.mock.calls[0]![0];
        expect(scan.isKnownDevice(known.id)).toBe(false);
        setKnownDevices([known]);
        leaveSearch();
        expect(scan.isKnownDevice(known.id)).toBe(true);
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
        expect(manager.stopDeviceScan).not.toHaveBeenCalled();

        service.removeKnownBluetoothDevice(known.id);
        expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
        dispose();
    });

    it('resumes once after a power cycle while inactive, only after rechecking permission', async () => {
        const { manager, activity, powerOn, setKnownDevices, dispose } = setup();
        setKnownDevices([known]);
        await powerOn();
        const power = manager.onAdapterStatusChange.mock.calls[0]![0];
        await activity(false);
        power(false);
        power(true);
        const resumed = activity(true);
        void activity(true);
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
        await resumed;
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
        expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);

        dispose();
        expect(manager.stopDeviceScan).toHaveBeenCalledTimes(2);
    });

    it('detaches the adapter when permission is revoked and ignores late permission results after disposal', async () => {
        const { manager, deps, activity, powerOn, setKnownDevices, store, remove, dispose } =
            setup();
        setKnownDevices([known]);
        await powerOn();
        await activity(false);
        deps.queryPermission.mockResolvedValueOnce('blocked');
        await activity(true);
        expect(store.getState().bluetooth.permissionStatus).toBe('blocked');
        expect(remove).toHaveBeenCalledTimes(3);
        expect(store.getState().bluetooth.adapterStatus).toBe('unknown');
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

        await activity(false);
        const resumed = activity(true);
        dispose();
        await resumed;
        expect(manager.onAdapterStatusChange).toHaveBeenCalledTimes(1);
    });

    it('requests permission only for pairing, once per visit, including when the dialog resumes the app', async () => {
        const { service, activity, manager, deps, dispose } = setup('denied');
        await activity(true);
        expect(manager.onAdapterStatusChange).not.toHaveBeenCalled();
        const status = mock<() => void>();
        const leave = service.startPairing(status);
        void activity(false);
        await activity(true);
        await waitFor(() => expect(status).toHaveBeenCalledWith('denied'));
        expect(deps.queryPermission.mock.calls).toEqual([['check'], ['request']]);

        deps.queryPermission.mockResolvedValueOnce('granted');
        await service.requestPermission();
        expect(manager.onAdapterStatusChange).toHaveBeenCalledTimes(1);
        leave();
        dispose();
    });

    it('lets a remounted pairing screen inherit the permission request still in flight', async () => {
        const { service, activity, deps, store, dispose } = setup('denied');
        await activity(true);
        let deny: () => void = () => {};
        deps.queryPermission.mockReturnValueOnce(
            new Promise(resolve => {
                deny = () => resolve('denied');
            }),
        );
        const leaveFirst = service.startPairing(mock());
        leaveFirst();
        const leave = service.startPairing(mock());
        deny();
        await waitFor(() => expect(store.getState().bluetooth.permissionStatus).toBe('denied'));
        await activity(false);
        await activity(true);
        expect(deps.queryPermission.mock.calls).toEqual([['check'], ['request'], ['check']]);

        leave();
        service.startPairing(mock());
        expect(deps.queryPermission.mock.calls.at(-1)).toEqual(['request']);
        dispose();
    });

    it('ignores a stale permission check that resolves after a grant', async () => {
        const { manager, service, activity, deps, store, dispose } = setup();
        let deny: () => void = () => {};
        deps.queryPermission.mockReturnValueOnce(
            new Promise(resolve => {
                deny = () => resolve('denied');
            }),
        );
        const check = activity(true);
        await service.requestPermission();
        expect(manager.onAdapterStatusChange).toHaveBeenCalledTimes(1);
        deny();
        await check;
        expect(store.getState().bluetooth.permissionStatus).toBe('granted');
        dispose();
    });

    it('does not retry a failed scan when canceling pairing with known devices', async () => {
        const { service, manager, powerOn, setKnownDevices, dispose } = setup();
        setKnownDevices([known]);
        await powerOn();
        const status = mock<() => void>();
        const cancel = service.startPairing(status);
        const scan = manager.startDeviceScan.mock.calls[0]![0];
        scan.onError('location-disabled');
        cancel();
        expect(status.mock.calls).toEqual([['enabled'], ['location-disabled']]);
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);
        dispose();
    });

    it('does not restart a failed scan on store changes until the app resumes', async () => {
        const { manager, activity, powerOn, setKnownDevices, dispose } = setup();
        setKnownDevices([known]);
        await powerOn();
        manager.startDeviceScan.mock.calls[0]![0].onError('scan-failed');
        manager.onNearbyDevicesChange.mock.calls[0]![0]([nearby]);
        setKnownDevices([known, { ...known, id: asBluetoothDeviceId('other') }]);
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

        await activity(false);
        await activity(true);
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
        dispose();
    });

    it('retries a failed scan with a growing delay and alerts only on the first failure', async () => {
        jest.useFakeTimers();
        const { service, manager, powerOn, setKnownDevices, activity, dispose } = setup();
        setKnownDevices([known]);
        await powerOn();
        const status = mock<() => void>();
        const leave = service.startPairing(status);
        status.mockClear();
        const failLatestScan = () =>
            manager.startDeviceScan.mock.calls.at(-1)![0].onError('location-disabled');

        const retryDelays: number[] = [];
        for (let attempt = 0; attempt < 6; attempt++) {
            failLatestScan();
            const scanCount = manager.startDeviceScan.mock.calls.length;
            let seconds = 0;
            while (manager.startDeviceScan.mock.calls.length === scanCount) {
                jest.advanceTimersByTime(1_000);
                seconds++;
            }
            retryDelays.push(seconds);
        }
        expect(retryDelays).toEqual([5, 10, 20, 40, 60, 60]);
        expect(status.mock.calls).toEqual([['location-disabled']]);

        failLatestScan();
        await activity(false);
        jest.advanceTimersByTime(60_000);
        expect(jest.getTimerCount()).toBe(0);
        leave();
        dispose();
    });

    it('starts the scan backoff and the location alert over once a retried scan works', async () => {
        jest.useFakeTimers();
        const { service, manager, powerOn, dispose } = setup();
        await powerOn();
        const status = mock<() => void>();
        const leave = service.startPairing(status);
        status.mockClear();
        const getLatestScan = () => manager.startDeviceScan.mock.calls.at(-1)![0];
        const secondsUntilRetry = () => {
            const scanCount = manager.startDeviceScan.mock.calls.length;
            let seconds = 0;
            while (manager.startDeviceScan.mock.calls.length === scanCount) {
                jest.advanceTimersByTime(1_000);
                seconds++;
            }

            return seconds;
        };

        getLatestScan().onError('location-disabled');
        expect(secondsUntilRetry()).toBe(5);
        getLatestScan().onError('scan-failed');
        expect(secondsUntilRetry()).toBe(10);
        getLatestScan().onScanSucceeded?.();
        getLatestScan().onError('location-disabled');
        expect(secondsUntilRetry()).toBe(5);
        expect(status.mock.calls).toEqual([['location-disabled'], ['location-disabled']]);
        leave();
        dispose();
    });

    it('forgets idle devices only when the scan is no longer needed, even after it failed', async () => {
        const { service, manager, activity, powerOn, dispose } = setup();
        await powerOn();
        const leave = service.startPairing(mock());
        manager.forgetIdleDevices.mockClear();
        await activity(false);
        expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
        expect(manager.forgetIdleDevices).not.toHaveBeenCalled();

        await activity(true);
        manager.startDeviceScan.mock.calls.at(-1)![0].onError('scan-failed');
        expect(manager.stopDeviceScan).toHaveBeenCalledTimes(2);
        expect(manager.forgetIdleDevices).not.toHaveBeenCalled();
        leave();
        expect(manager.forgetIdleDevices).toHaveBeenCalledTimes(1);
        dispose();
    });

    it('resumes a failed pairing scan and ignores errors from the previous scan', async () => {
        const { service, manager, powerOn, activity, dispose } = setup();
        await powerOn();
        const search = mock<() => void>();
        const leaveSearch = service.startPairing(search);
        const scan = manager.startDeviceScan.mock.calls[0]![0];
        scan.onError('location-disabled');
        await activity(false);
        await activity(true);
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(2);
        search.mockClear();
        scan.onError('location-disabled');
        expect(search).not.toHaveBeenCalled();
        expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
        leaveSearch();
        dispose();
    });

    it('reconsiders nearby devices once permission has been checked on resume', async () => {
        const { manager, activity, powerOn, setKnownDevices, dispose } = setup();
        setKnownDevices([known]);
        await powerOn();
        await activity(false);
        manager.onNearbyDevicesChange.mock.calls[0]![0]([nearby]);
        expect(manager.connectDevice).not.toHaveBeenCalled();

        await activity(true);
        expect(manager.connectDevice).toHaveBeenCalledTimes(1);
        expect(manager.connectDevice).toHaveBeenCalledWith({ deviceId: known.id });
        dispose();
    });

    it('waits for pairing mode to end, deduplicates connections and allows retry after failure', async () => {
        const { manager, service, powerOn, setKnownDevices, dispose } = setup();
        setKnownDevices([known]);
        await powerOn();
        const advertise = manager.onNearbyDevicesChange.mock.calls[0]![0];
        advertise([{ ...nearby, manufacturerData: [1, 0, 6] }]);
        expect(manager.connectDevice).not.toHaveBeenCalled();

        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
        manager.connectDevice.mockRejectedValueOnce(new Error(known.id));
        advertise([nearby]);
        advertise([nearby]);
        await service.connect(known.id);
        expect(manager.connectDevice).toHaveBeenCalledTimes(1);
        expect(consoleError).toHaveBeenCalledTimes(1);
        expect(JSON.stringify(consoleError.mock.calls)).not.toContain(known.id);
        consoleError.mockRestore();
        await service.connect(known.id);
        expect(manager.connectDevice).toHaveBeenCalledTimes(2);
        dispose();
    });

    it('allows manual connection of a new device and forwards pairing feedback', async () => {
        const { manager, service, deps, powerOn, store, onConnection, dispose } = setup();
        await powerOn();
        const leave = service.startPairing(mock());
        manager.onNearbyDevicesChange.mock.calls[0]![0]([
            { ...nearby, manufacturerData: [1, 0, 6] },
        ]);
        expect(manager.connectDevice).not.toHaveBeenCalled();
        await service.connect(known.id);
        expect(manager.connectDevice).toHaveBeenCalledTimes(1);

        const change = manager.onDeviceConnectionStatusChange.mock.calls[0]![0];
        change({ deviceId: known.id, connectionStatus: { type: 'pairing-canceled' } });
        change({
            deviceId: known.id,
            connectionStatus: { type: 'pairing-error', error: 'failed' },
        });
        change({ deviceId: known.id, connectionStatus: { type: 'connected' } });
        expect(store.getState().bluetooth.nearbyDevices?.[0]?.connectionStatus.type).toBe(
            'connected',
        );
        expect(onConnection.mock.calls).toEqual([['pairing-canceled'], ['pairing-error']]);
        expect(deps.reportDevicePaired).toHaveBeenCalledTimes(1);
        leave();
        dispose();
    });

    it('subscribes once when started again and stops only on the latest dispose', async () => {
        const { service, deps, manager, powerOn, setKnownDevices, dispose } = setup();
        setKnownDevices([known]);
        await powerOn();
        const latestOnConnection = mock<() => void>();
        const disposeLatest = service.start(latestOnConnection);
        expect(deps.subscribe).toHaveBeenCalledTimes(1);
        expect(deps.observeAppActivity).toHaveBeenCalledTimes(1);

        dispose();
        expect(manager.stopDeviceScan).not.toHaveBeenCalled();
        manager.onDeviceConnectionStatusChange.mock.calls[0]![0]({
            deviceId: known.id,
            connectionStatus: { type: 'pairing-canceled' },
        });
        expect(latestOnConnection).toHaveBeenCalledWith('pairing-canceled');

        disposeLatest();
        expect(manager.stopDeviceScan).toHaveBeenCalledTimes(1);
    });

    it('lets the latest pairing screen win and ignores leaving an earlier one', async () => {
        const { service, manager, powerOn, dispose } = setup();
        await powerOn();
        const earlierStatus = mock<() => void>();
        const leaveEarlier = service.startPairing(earlierStatus);
        const latestStatus = mock<() => void>();
        const leaveLatest = service.startPairing(latestStatus);
        expect(manager.startDeviceScan).toHaveBeenCalledTimes(1);

        leaveEarlier();
        expect(manager.stopDeviceScan).not.toHaveBeenCalled();
        manager.startDeviceScan.mock.calls[0]![0].onError('location-disabled');
        expect(earlierStatus).not.toHaveBeenCalledWith('location-disabled');
        expect(latestStatus).toHaveBeenCalledWith('location-disabled');

        leaveLatest();
        dispose();
    });
});
