import { combineReducers } from '@reduxjs/toolkit';

import {
    type BluetoothDeviceCommon,
    prepareBluetoothReducerCreator,
    prepareInitialState,
} from '@suite-common/bluetooth';
import { createBluetoothDeviceCommon } from '@suite-common/bluetooth/mocks';
import {
    type DeviceReducerState,
    deviceActions,
    deviceInitialState,
    prepareDeviceReducer,
    selectDevices,
} from '@suite-common/device';
import { preparePersistentDeviceDataReducer } from '@suite-common/persistent-device-data';
import { type OpenModalDep, type TrezorDevice, asDeviceKey } from '@suite-common/suite-types';
import {
    defaultDevicePersistentData,
    mockConnectDevice,
    mockOpenModal,
    mockSuiteDevice,
} from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, filterThunkActionTypes } from '@suite-common/test-utils';
import { type ThpRootState, initialThpState, prepareThpReducer } from '@suite-common/thp';
import TrezorConnect, {
    DEVICE,
    type Device,
    TrezorPushNotificationMode,
    TrezorPushNotificationType,
    asBluetoothDeviceId,
} from '@trezor/connect';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { forgetPersistentDataPreloadedStateFixture } from './__fixtures__/forgetPersistentDataPreloadedState';
import { handleDeviceDisconnectFixture } from './__fixtures__/handleDeviceDisconnect';
import {
    type ForgetDevicePersistentDataThunkDeps,
    type ForgetDevicePersistentDataThunkState,
    type HandleDeviceDisconnectThunkState,
    forgetDevicePersistentDataThunk,
    forgetDeviceThunk,
    handleDeviceDisconnectThunk,
    wipeDeviceThunk,
} from './deviceThunks';
import { preparePushNotificationMiddleware } from './preparePushNotificationMiddleware';

const deviceReducer = prepareDeviceReducer({
    actionTypes: {
        setDeviceMetadata: mockActionType('setDeviceMetadata'),
        setDeviceMetadataPasswords: mockActionType('setDeviceMetadataPasswords'),
        storageLoad: mockActionType('storageLoad'),
    },
    reducers: {
        setDeviceMetadataPasswordsReducer: mockReducer(),
        setDeviceMetadataReducer: mockReducer(),
        storageLoadDevices: mockReducer(),
    },
});
const bluetoothReducer = prepareBluetoothReducerCreator<BluetoothDeviceCommon>()({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});
const thpReducer = prepareThpReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});
const persistentDeviceDataReducer = preparePersistentDeviceDataReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadPersistentDeviceData: mockReducer() },
});
type Deps = ForgetDevicePersistentDataThunkDeps & { actions: OpenModalDep };
const extra: Deps = {
    actions: { openModal: mockOpenModal() },
    thunks: {
        forgetBluetoothDevice: jest.fn(() => () => undefined),
    },
};

// THP is extra because this test also asserts cleanup handled by the THP reducer.
type State = ForgetDevicePersistentDataThunkState & ThpRootState;

const initStore = (preloadedState: State = forgetPersistentDataPreloadedStateFixture) =>
    createTestCompositionRoot<Deps, State>({
        extra,
        middleware: [preparePushNotificationMiddleware(() => ({}))],
        reducer: combineReducers({
            bluetooth: bluetoothReducer,
            device: deviceReducer,
            thp: thpReducer,
            persistentDeviceData: persistentDeviceDataReducer,
        }),
        preloadedState,
    }).services.store;

describe(forgetDevicePersistentDataThunk.name, () => {
    it('forgets a single device data with Bluetooth and THP', async () => {
        const store = initStore();
        await store.dispatch(forgetDevicePersistentDataThunk({ deviceId: 'device-id-1' }));
        const state = store.getState();

        // device-id-1 persistent data is removed, others remain
        expect(state.persistentDeviceData.devices.map(d => d.device_id)).toEqual([
            'device-id-2',
            'device-id-3',
        ]);
        // BT known device 'bt-id-1' is removed, others remain
        expect(state.bluetooth.knownDevices.map(d => d.id)).toEqual(['bt-id-4']);
        // THP credentials '1A', '1B' are removed, '1C' was not found, others remain
        expect(state.thp.credentials.map(c => c.credential)).toEqual(['2', '4']);
    });

    it('forgets a single device data with THP, but no Bluetooth data', async () => {
        const store = initStore();
        await store.dispatch(forgetDevicePersistentDataThunk({ deviceId: 'device-id-2' }));
        const state = store.getState();

        expect(state.persistentDeviceData.devices.map(d => d.device_id)).toEqual([
            'device-id-1',
            'device-id-3',
        ]);
        expect(state.bluetooth).toEqual(forgetPersistentDataPreloadedStateFixture.bluetooth);
        expect(state.thp.credentials.map(c => c.credential)).toEqual(['1A', '1B', '4']);
    });

    it('forgets a single device data with pointer to non-existent data', async () => {
        const store = initStore();
        await store.dispatch(forgetDevicePersistentDataThunk({ deviceId: 'device-id-3' }));
        const state = store.getState();

        expect(state.persistentDeviceData.devices.map(d => d.device_id)).toEqual([
            'device-id-1',
            'device-id-2',
        ]);
        expect(state.bluetooth).toEqual(forgetPersistentDataPreloadedStateFixture.bluetooth);
        expect(state.thp).toEqual(forgetPersistentDataPreloadedStateFixture.thp);
    });

    it('does nothing for a non-existent device', async () => {
        const store = initStore();
        await store.dispatch(forgetDevicePersistentDataThunk({ deviceId: 'device-id-4' }));
        const state = store.getState();
        expect(state).toEqual(forgetPersistentDataPreloadedStateFixture);
    });
});

type Store = ReturnType<typeof initStore>;
type TrezorName = 'A' | 'B';

const mockWallet = (trezor: TrezorName, instance: number, device?: Partial<TrezorDevice>) =>
    mockSuiteDevice(
        {
            key: asDeviceKey(`${trezor}${instance}`),
            path: `path-${trezor}`,
            descriptor: { apiType: 'bluetooth', id: `bt-${trezor}` },
            connected: true,
            remember: true,
            instance,
            state: { staticSessionId: `wallet${instance}@${trezor}:${instance}` },
            useEmptyPassphrase: instance === 1,
            ...device,
        },
        { device_id: trezor },
    );

const getTwoTrezorsState = (devices: TrezorDevice[], selectedDevice?: TrezorDevice): State => ({
    device: { ...deviceInitialState, devices, selectedDevice },
    persistentDeviceData: {
        devices: ['A', 'B'].map(trezor => ({
            ...defaultDevicePersistentData,
            device_id: trezor,
            descriptors: [{ apiType: 'bluetooth', id: `bt-${trezor}` }],
        })),
    },
    bluetooth: {
        ...prepareInitialState<BluetoothDeviceCommon>(),
        knownDevices: ['A', 'B'].map(trezor =>
            createBluetoothDeviceCommon({
                id: asBluetoothDeviceId(`bt-${trezor}`),
                deviceId: trezor,
            }),
        ),
    },
    thp: initialThpState,
});

const getStoredData = ({ device, persistentDeviceData, bluetooth }: State) => ({
    wallets: device.devices.flatMap(({ state }) => state?.staticSessionId ?? []),
    persistentDeviceData: persistentDeviceData.devices.map(d => d.device_id),
    knownBluetoothDevices: bluetooth.knownDevices.map(({ id }) => id),
});

const getDevicesToReconnect = (store: Store) =>
    selectDevices(store.getState())
        .filter(({ reconnectRequested }) => reconnectRequested)
        .map(({ id }) => id);

const DATA_OF_A = {
    wallets: ['wallet1@A:1', 'wallet2@A:2'],
    persistentDeviceData: ['A'],
    knownBluetoothDevices: ['bt-A'],
};
const DATA_OF_B = {
    wallets: ['wallet1@B:1', 'wallet2@B:2'],
    persistentDeviceData: ['B'],
    knownBluetoothDevices: ['bt-B'],
};
const DATA_OF_BOTH = {
    wallets: [...DATA_OF_A.wallets, ...DATA_OF_B.wallets],
    persistentDeviceData: ['A', 'B'],
    knownBluetoothDevices: ['bt-A', 'bt-B'],
};

const mockWalletsOf = (trezor: TrezorName, device?: Partial<TrezorDevice>) => [
    mockWallet(trezor, 1, device),
    mockWallet(trezor, 2, device),
];

describe('forgetDeviceThunk', () => {
    const walletsOfA = mockWalletsOf('A');
    const walletsOfB = mockWalletsOf('B');
    const devices = [...walletsOfA, ...walletsOfB];

    it('forgets the selected device when no device is given', async () => {
        const store = initStore(getTwoTrezorsState(devices, walletsOfA[1]));
        await store.dispatch(forgetDeviceThunk());

        expect(getStoredData(store.getState())).toEqual(DATA_OF_B);
    });

    it('forgets the given device, not the selected one', async () => {
        const store = initStore(getTwoTrezorsState(devices, walletsOfB[0]));
        await store.dispatch(forgetDeviceThunk({ deviceId: 'A' }));

        expect(getStoredData(store.getState())).toEqual(DATA_OF_B);
    });

    it('forgets only the persistent data of a given device whose wallets are already gone', async () => {
        const store = initStore(getTwoTrezorsState(walletsOfB, walletsOfB[0]));
        await store.dispatch(forgetDeviceThunk({ deviceId: 'A' }));

        expect(getStoredData(store.getState())).toEqual(DATA_OF_B);
    });

    it('forgets nothing when the given device is unknown', async () => {
        const store = initStore(getTwoTrezorsState(devices, walletsOfB[0]));
        await store.dispatch(forgetDeviceThunk({ deviceId: 'unknown' }));

        expect(getStoredData(store.getState())).toEqual(DATA_OF_BOTH);
    });
});

describe('preparePushNotificationMiddleware', () => {
    const notify = async (state: State, device: Device, type: TrezorPushNotificationType) => {
        const store = initStore(state);
        const mode = TrezorPushNotificationMode.NormalMode;
        store.dispatch(deviceActions.devicePushNotification({ device, mode, type }));
        // The middleware does not wait for the thunks.
        await new Promise(resolve => setTimeout(resolve));

        return store;
    };

    const mockLockedDevice = (bluetoothId: string): Device => ({
        ...mockConnectDevice({ type: 'unacquired' }),
        descriptor: { apiType: 'bluetooth', id: bluetoothId },
    });

    const { UNPAIR, WIPE } = TrezorPushNotificationType;

    describe.each([
        { event: 'unpaired', type: UNPAIR, remember: true },
        { event: 'unpaired', type: UNPAIR, remember: false },
        { event: 'wiped', type: WIPE, remember: true },
        { event: 'wiped', type: WIPE, remember: false },
    ])('a device $event on the device, with remember: $remember', ({ type, remember }) => {
        const walletsOfA = mockWalletsOf('A', { remember });
        const walletsOfB = mockWalletsOf('B', { remember });
        const devices = [...walletsOfA, ...walletsOfB];

        it.each([
            { description: 'another device', selectedDevice: walletsOfB[0] },
            { description: 'its standard wallet', selectedDevice: walletsOfA[0] },
            { description: 'its passphrase wallet', selectedDevice: walletsOfA[1] },
        ])('is forgotten when $description is selected', async ({ selectedDevice }) => {
            const state = getTwoTrezorsState(devices, selectedDevice);
            const store = await notify(state, mockConnectDevice({ id: 'A' }), type);

            expect(getStoredData(store.getState())).toEqual(DATA_OF_B);
        });

        it('is forgotten when it is locked and reports no id', async () => {
            const state = getTwoTrezorsState(devices, walletsOfB[0]);
            const store = await notify(state, mockLockedDevice('bt-A'), type);

            expect(getStoredData(store.getState())).toEqual(DATA_OF_B);
        });

        it('forgets nothing when Suite does not know the device', async () => {
            const state = getTwoTrezorsState(devices, walletsOfB[0]);
            const store = await notify(state, mockLockedDevice('bt-unknown'), type);

            expect(getStoredData(store.getState())).toEqual(DATA_OF_BOTH);
        });
    });

    it('finds a locked device that has no persistent data among the known Bluetooth devices', async () => {
        const [walletOfB] = mockWalletsOf('B');
        const state = getTwoTrezorsState([...mockWalletsOf('A'), ...mockWalletsOf('B')], walletOfB);
        state.persistentDeviceData.devices = [];
        const store = await notify(state, mockLockedDevice('bt-A'), UNPAIR);

        expect(getStoredData(store.getState())).toEqual({ ...DATA_OF_B, persistentDeviceData: [] });
    });

    it('asks to reconnect the wiped device, not another one that is selected', async () => {
        const walletsOfA = mockWalletsOf('A');
        const walletsOfB = mockWalletsOf('B');
        const devices = [...walletsOfA, ...walletsOfB];
        const wipeDeviceA = (selectedDevice?: TrezorDevice) =>
            notify(
                getTwoTrezorsState(devices, selectedDevice),
                mockConnectDevice({ id: 'A' }),
                WIPE,
            );

        expect(getDevicesToReconnect(await wipeDeviceA(walletsOfA[1]))).toEqual(['A']);
        expect(getDevicesToReconnect(await wipeDeviceA(walletsOfB[1]))).toEqual([]);
    });
});

describe('wipeDeviceThunk', () => {
    const wipeSelectedDeviceA = async (
        remember: boolean,
        onWipe: (store: Store) => void,
        response: Awaited<ReturnType<typeof TrezorConnect.wipeDevice>>,
    ) => {
        const walletsOfA = mockWalletsOf('A', { remember });
        const devices = [...walletsOfA, ...mockWalletsOf('B', { remember })];
        const store = initStore(getTwoTrezorsState(devices, walletsOfA[1]));
        jest.spyOn(TrezorConnect, 'wipeDevice').mockImplementation(() => {
            onWipe(store);

            return Promise.resolve(response);
        });
        await store.dispatch(wipeDeviceThunk());
        // The thunk does not wait for the cleanup.
        await new Promise(resolve => setTimeout(resolve));

        return store;
    };
    const success = { success: true, payload: { message: 'Device wiped' } } as const;
    const disconnected = {
        success: false,
        error: { code: 'Device_Disconnected', message: 'device disconnected' },
    } as const;
    const wipedDeviceA = mockConnectDevice(
        { path: 'path-A', descriptor: { apiType: 'bluetooth', id: 'bt-A' } },
        { device_id: 'A-wiped' },
    );
    // The wiped device is stored under its new id like any newly connected device.
    const DATA_AFTER_WIPE = { ...DATA_OF_B, persistentDeviceData: ['B', 'A-wiped'] };
    const walletOfB = mockWallet('B', 1);

    describe.each([{ remember: true }, { remember: false }])(
        'with remember: $remember',
        ({ remember }) => {
            it('cleans up the wiped device under its old and new id', async () => {
                const onWipe = (store: Store) => {
                    store.dispatch(deviceActions.deviceChanged(wipedDeviceA));
                    // Suite keeps the selected device in sync with its entry.
                    const { devices, selectedDevice } = store.getState().device;
                    devices
                        .filter(({ key }) => key === selectedDevice?.key)
                        .forEach(d => store.dispatch(deviceActions.updateSelectedDevice(d)));
                };
                const store = await wipeSelectedDeviceA(remember, onWipe, success);

                expect(getStoredData(store.getState())).toEqual(DATA_AFTER_WIPE);
                expect(getDevicesToReconnect(store)).toEqual(['A-wiped']);
            });

            it('leaves another device alone that was selected during the wipe', async () => {
                const onWipe = (store: Store) => {
                    store.dispatch(deviceActions.deviceChanged(wipedDeviceA));
                    store.dispatch(deviceActions.selectDevice(walletOfB));
                };
                const store = await wipeSelectedDeviceA(remember, onWipe, success);

                expect(getStoredData(store.getState())).toEqual(DATA_AFTER_WIPE);
                expect(getDevicesToReconnect(store)).toEqual([]);
            });

            it('leaves another device alone that was selected because the wiped one disconnected', async () => {
                const onWipe = (store: Store) => {
                    const walletOfA = mockWallet('A', 1, { remember });
                    store.dispatch(deviceActions.deviceDisconnect(walletOfA));
                    store.dispatch(deviceActions.selectDevice(walletOfB));
                };
                const store = await wipeSelectedDeviceA(remember, onWipe, disconnected);

                expect(getStoredData(store.getState())).toEqual(DATA_OF_B);
                expect(selectDevices(store.getState()).map(({ id }) => id)).toEqual(['B', 'B']);
                expect(getDevicesToReconnect(store)).toEqual([]);
            });

            it('cleans up nothing when the wipe is cancelled', async () => {
                const cancelled = {
                    success: false,
                    error: { code: 'Failure_ActionCancelled', message: 'Cancelled' },
                } as const;
                const store = await wipeSelectedDeviceA(remember, () => {}, cancelled);

                expect(getStoredData(store.getState())).toEqual(DATA_OF_BOTH);
            });
        },
    );

    it('forgets nothing when the wiped device is in bootloader mode and reports no id', async () => {
        const bootloaderDevice = mockSuiteDevice(
            { key: asDeviceKey('bootloader'), connected: true, mode: 'bootloader' },
            { device_id: null, bootloader_mode: true },
        );
        const devices = [bootloaderDevice, ...mockWalletsOf('A'), ...mockWalletsOf('B')];
        const store = initStore(getTwoTrezorsState(devices, bootloaderDevice));
        jest.spyOn(TrezorConnect, 'wipeDevice').mockResolvedValue(success);
        await store.dispatch(wipeDeviceThunk());
        await new Promise(resolve => setTimeout(resolve));

        expect(getStoredData(store.getState())).toEqual(DATA_OF_BOTH);
        expect(store.getState().device.selectedDevice?.reconnectRequested).toBe(true);
    });
});

const getDisconnectInitialState = (state?: {
    device?: Partial<DeviceReducerState>;
}): HandleDeviceDisconnectThunkState => ({
    device: {
        ...deviceReducer(undefined, { type: 'foo' }),
        ...state?.device,
    },
});

const initDisconnectStore = (state: HandleDeviceDisconnectThunkState) =>
    createTestCompositionRoot<
        ForgetDevicePersistentDataThunkDeps,
        HandleDeviceDisconnectThunkState
    >({
        extra,
        reducer: combineReducers({
            device: deviceReducer,
        }),
        preloadedState: state,
    }).services.store;

describe(handleDeviceDisconnectThunk.name, () => {
    handleDeviceDisconnectFixture.forEach(fixture => {
        it(`handleDeviceDisconnect: ${fixture.description}`, async () => {
            const state = getDisconnectInitialState(fixture.state);
            const store = initDisconnectStore(state);

            store.dispatch({
                type: DEVICE.DISCONNECT,
                payload: fixture.device,
            });
            await store.dispatch(handleDeviceDisconnectThunk(fixture.device));

            const actions = filterThunkActionTypes(store.getActions());

            if (!fixture.result) {
                expect(actions.pop()?.type).toEqual(deviceActions.deviceDisconnect.type);
            } else {
                const action = actions.pop();

                if (fixture.result.type) {
                    expect(action?.type).toEqual(fixture.result.type);
                }
                expect(action?.payload).toEqual(fixture.result.payload);
            }
        });
    });
});
