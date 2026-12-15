import { bluetoothActions, parseManufacturerData } from '@suite-common/bluetooth';
import { createLightStore } from '@suite-native/test-utils-store';
import { asBluetoothDeviceId } from '@trezor/connect';
import { mock } from '@trezor/dependency-injection';
import { mockActionType } from '@trezor/redux-utils/mocks';
import { createBluetoothManager } from '@trezor/transport-native-bluetooth';

import { prepareBluetoothReducer } from './bluetoothSlice';
import { type BluetoothServiceDeps, createBluetoothService } from './createBluetoothService';
import {
    selectBluetoothDiscovery,
    selectIsKnownBluetoothDeviceById,
    selectIsStaleNearbyBluetoothDevice,
} from './selectors';
import { type BluetoothDevice } from './types';

jest.mock('react-native-ble-plx', () => ({
    BleError: Error,
    BleErrorCode: {
        OperationCancelled: 2,
        DeviceDisconnected: 201,
        DeviceMTUChangeFailed: 402,
        LocationServicesDisabled: 601,
    },
}));

// Manufacturer data with and without the pairing mode flag.
const PAIRING_MODE = 'KQ8BAAYAAAA=';
const NORMAL_MODE = 'KQ8AAAYAAAA=';
// Advertised by old firmware, which makes a device visible before it is known.
const TREZOR_SERVICE_UUID = '8c000001-a59b-4d58-a9ad-073df69fa1b1';

const known: BluetoothDevice = {
    id: asBluetoothDeviceId('known'),
    name: 'Trezor',
    connectionStatus: { type: 'disconnected' },
    manufacturerData: parseManufacturerData([0, 0, 6, 0, 0, 0]),
    lastUpdatedTimestamp: 1,
};

type ScanListener = (error: Error | null, device: unknown) => void;

// The real service, manager, reducer and selectors, with only the native BLE manager faked.
const setup = () => {
    jest.useFakeTimers();
    const store = createLightStore({
        reducer: {
            bluetooth: prepareBluetoothReducer({
                actionTypes: { storageLoad: mockActionType('storageLoad') },
            }),
        },
    });
    const native = {
        onStateChange: jest.fn((_listener: (state: string) => void) => ({ remove: jest.fn() })),
        onDeviceDisconnected: jest.fn(() => ({ remove: jest.fn() })),
        // Every connection attempt starts by looking the device up.
        devices: jest.fn(() => Promise.reject(new Error('Unavailable'))),
        connectedDevices: jest.fn(() => Promise.resolve([])),
        connectToDevice: jest.fn(),
        stopDeviceScan: jest.fn(() => Promise.resolve()),
        startDeviceScan: jest.fn((_uuids: null, _options: object, _listener: ScanListener) =>
            Promise.resolve(),
        ),
    };
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const bluetoothManager = createBluetoothManager({ createBleManager: () => native });
    const observeAppActivity = mock<BluetoothServiceDeps['observeAppActivity']>(() => () => {});
    const service = createBluetoothService({
        dispatch: store.dispatch,
        getDiscovery: () => selectBluetoothDiscovery(store.getState()),
        isKnownDevice: id => selectIsKnownBluetoothDeviceById(store.getState(), id),
        isStaleDevice: id => selectIsStaleNearbyBluetoothDevice(store.getState(), id),
        subscribe: store.subscribe,
        observeAppActivity,
        queryPermission: () => Promise.resolve('granted'),
        reportDevicePaired: () => {},
        bluetoothManager,
    });
    const dispose = service.start(() => {});
    const setAppActive = observeAppActivity.mock.calls[0]![0];
    const setAdapterState = async (state: 'PoweredOn' | 'PoweredOff') => {
        native.onStateChange.mock.calls[0]![0](state);
        await jest.advanceTimersByTimeAsync(0);
    };
    const powerOn = async () => {
        await setAppActive(true);
        await setAdapterState('PoweredOn');
    };
    const advertise = async (manufacturerData = NORMAL_MODE) => {
        // Lets the scan that the service started asynchronously run first.
        await jest.advanceTimersByTimeAsync(0);
        native.startDeviceScan.mock.calls.at(-1)![2](null, {
            id: known.id,
            localName: known.name,
            serviceUUIDs: [TREZOR_SERVICE_UUID],
            manufacturerData,
        });
        await jest.advanceTimersByTimeAsync(0);
    };
    const advertiseEverySecond = async (seconds: number, manufacturerData = NORMAL_MODE) => {
        for (let second = 0; second < seconds; second++) {
            await jest.advanceTimersByTimeAsync(1_000);
            await advertise(manufacturerData);
        }
    };
    const getConnectionAttempts = () => native.devices.mock.calls.length;
    const getConnectionStatuses = () => {
        const { knownDevices, nearbyDevices } = store.getState().bluetooth;

        return [...knownDevices, ...(nearbyDevices ?? [])].map(
            ({ connectionStatus }) => connectionStatus.type,
        );
    };
    const getNearbyIds = () => store.getState().bluetooth.nearbyDevices?.map(({ id }) => id);
    const setKnownDevices = (knownDevices: BluetoothDevice[]) =>
        store.dispatch(bluetoothActions.knownDevicesUpdateAction({ knownDevices }));

    return {
        service,
        dispose,
        setAppActive,
        setAdapterState,
        powerOn,
        advertise,
        advertiseEverySecond,
        getConnectionAttempts,
        getConnectionStatuses,
        getNearbyIds,
        setKnownDevices,
        native,
    };
};

describe('Bluetooth service with the manager', () => {
    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('does not retry a failed device once it advertises pairing mode', async () => {
        const {
            powerOn,
            advertise,
            advertiseEverySecond,
            getConnectionAttempts,
            setKnownDevices,
            dispose,
        } = setup();
        setKnownDevices([known]);
        await powerOn();
        await advertise();
        expect(getConnectionAttempts()).toBe(1);

        await advertiseEverySecond(4);
        // The backoff expires with an advertisement that switched the device to pairing mode.
        await advertiseEverySecond(1, PAIRING_MODE);
        await advertiseEverySecond(3, PAIRING_MODE);
        expect(getConnectionAttempts()).toBe(1);

        await advertise();
        expect(getConnectionAttempts()).toBe(2);
        dispose();
    });

    it('shows a device connecting while the retry after an expired backoff is pending', async () => {
        const {
            powerOn,
            advertise,
            advertiseEverySecond,
            getConnectionAttempts,
            getConnectionStatuses,
            setKnownDevices,
            native,
            dispose,
        } = setup();
        setKnownDevices([known]);
        await powerOn();
        await advertise();
        expect(getConnectionStatuses()).toEqual(['connection-error', 'connection-error']);

        native.devices.mockReturnValueOnce(new Promise(() => {}));
        await advertiseEverySecond(5);
        expect(getConnectionAttempts()).toBe(2);
        expect(getConnectionStatuses()).toEqual(['connecting', 'connecting']);
        dispose();
    });

    it('waits for a fresh advertisement before connecting after a long time in the background', async () => {
        const {
            service,
            powerOn,
            setAppActive,
            advertise,
            getConnectionAttempts,
            getNearbyIds,
            setKnownDevices,
            dispose,
        } = setup();
        await powerOn();
        service.startPairing(() => {});
        await advertise();
        expect(getNearbyIds()).toEqual([known.id]);

        // The open device list keeps the device while the app is in the background.
        await setAppActive(false);
        expect(getNearbyIds()).toEqual([known.id]);
        setKnownDevices([known]);
        await jest.advanceTimersByTimeAsync(10 * 60_000);
        await setAppActive(true);
        await jest.advanceTimersByTimeAsync(2_000);
        expect(getNearbyIds()).toEqual([known.id]);
        expect(getConnectionAttempts()).toBe(0);

        await advertise();
        expect(getConnectionAttempts()).toBe(1);
        dispose();
    });

    it('forgets the devices of a failed pairing scan once pairing is canceled', async () => {
        const { service, powerOn, advertise, getNearbyIds, native, dispose } = setup();
        await powerOn();
        const leave = service.startPairing(() => {});
        await advertise(PAIRING_MODE);
        native.startDeviceScan.mock.calls.at(-1)![2](new Error('Scan failed'), null);
        expect(getNearbyIds()).toEqual([known.id]);

        leave();
        expect(getNearbyIds()).toEqual([]);
        dispose();
    });

    it('refuses to connect to a stale device until it advertises again', async () => {
        const { service, powerOn, setAppActive, advertise, getConnectionAttempts, dispose } =
            setup();
        await powerOn();
        service.startPairing(() => {});
        await advertise(PAIRING_MODE);
        await setAppActive(false);
        await setAppActive(true);
        await service.connect(known.id);
        expect(getConnectionAttempts()).toBe(0);

        await advertise(PAIRING_MODE);
        await service.connect(known.id);
        expect(getConnectionAttempts()).toBe(1);
        dispose();
    });

    it('shows an unchanged device again after an adapter power cycle', async () => {
        const { service, powerOn, setAdapterState, advertise, getNearbyIds, dispose } = setup();
        await powerOn();
        service.startPairing(() => {});
        await advertise();
        expect(getNearbyIds()).toEqual([known.id]);

        await setAdapterState('PoweredOff');
        expect(getNearbyIds()).toEqual([]);
        await setAdapterState('PoweredOn');
        await advertise();
        expect(getNearbyIds()).toEqual([known.id]);
        dispose();
    });
});
