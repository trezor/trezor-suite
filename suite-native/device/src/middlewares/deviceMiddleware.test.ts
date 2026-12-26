import { combineReducers } from '@reduxjs/toolkit';

import { bluetoothActions } from '@suite-common/bluetooth';
import {
    type DeviceRootState,
    deviceActions,
    deviceInitialState,
    prepareDeviceReducer,
} from '@suite-common/device';
import { type SuiteSync } from '@suite-common/suite-sync-types';
import { type TrezorDevice, asDeviceKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type AccountsRootState, type DiscoveryRootState } from '@suite-common/wallet-core';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import {
    type NativeBluetoothRootState,
    bluetoothInitialState,
    forgetBluetoothDeviceThunk,
    prepareBluetoothReducer,
} from '@suite-native/bluetooth';
import { asBluetoothDeviceId } from '@trezor/connect';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { prepareDeviceMiddleware } from './deviceMiddleware';

type State = DeviceRootState & NativeBluetoothRootState & AccountsRootState & DiscoveryRootState;
type TrezorName = 'A' | 'B';

const reducer = combineReducers({
    device: prepareDeviceReducer({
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
    }),
    bluetooth: prepareBluetoothReducer({
        actionTypes: { storageLoad: mockActionType('storageLoad') },
    }),
    wallet: (state: State['wallet'] = { accounts: [], discovery: {} }) => state,
});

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
            ...device,
        },
        { device_id: trezor },
    );

const suiteSync: Partial<SuiteSync> = { turnOffSuiteSyncForWallet: jest.fn() };

const initStore = (devices: TrezorDevice[]) =>
    createTestCompositionRoot<void, State>({
        middleware: [
            prepareDeviceMiddleware(() => ({
                services: {
                    analytics: mockNativeAnalytics(),
                    suiteSync: suiteSync as SuiteSync,
                },
            })),
        ],
        reducer,
        preloadedState: {
            device: { ...deviceInitialState, devices, selectedDevice: devices[0] },
            bluetooth: bluetoothInitialState,
            wallet: { accounts: [], discovery: {} },
        },
    }).services.store;

type Store = ReturnType<typeof initStore>;

const WALLETS_OF_A = ['wallet1@A:1', 'wallet2@A:2'];
const WALLETS_OF_B = ['wallet1@B:1', 'wallet2@B:2'];
const ALL_WALLETS = [...WALLETS_OF_A, ...WALLETS_OF_B];

type DisconnectParams = {
    trezor: TrezorName;
    remember: boolean;
    askToUnpair: (store: Store) => unknown;
};

const getWalletsAfterDisconnect = async ({ trezor, remember, askToUnpair }: DisconnectParams) => {
    const store = initStore([
        mockWallet('A', 1, { remember }),
        mockWallet('A', 2, { remember }),
        mockWallet('B', 1, { remember }),
        mockWallet('B', 2, { remember }),
    ]);
    await askToUnpair(store);
    store.dispatch(deviceActions.deviceDisconnect(mockWallet(trezor, 1, { remember })));

    return store.getState().device.devices.map(({ state }) => state?.staticSessionId);
};

describe('prepareDeviceMiddleware', () => {
    describe('when the user is asked to unpair device A in the system settings', () => {
        const askToUnpair = (store: Store) =>
            store.dispatch(
                forgetBluetoothDeviceThunk({ bluetoothId: asBluetoothDeviceId('bt-A') }),
            );

        it.each([{ remember: true }, { remember: false }])(
            'forgets device A when it disconnects, with remember: $remember',
            async ({ remember }) => {
                const params = { trezor: 'A', remember, askToUnpair } as const;

                expect(await getWalletsAfterDisconnect(params)).toEqual(WALLETS_OF_B);
            },
        );

        it('keeps another remembered device when it disconnects', async () => {
            const params = { trezor: 'B', remember: true, askToUnpair } as const;

            expect(await getWalletsAfterDisconnect(params)).toEqual(ALL_WALLETS);
        });

        it('forgets another device that is not remembered when it disconnects', async () => {
            const params = { trezor: 'B', remember: false, askToUnpair } as const;

            expect(await getWalletsAfterDisconnect(params)).toEqual(WALLETS_OF_A);
        });
    });

    it.each(['A', 'B'] as const)(
        'keeps remembered device %s when the user closed the request before it disconnects',
        async trezor => {
            const askToUnpair = async (store: Store) => {
                await store.dispatch(
                    forgetBluetoothDeviceThunk({ bluetoothId: asBluetoothDeviceId('bt-A') }),
                );
                store.dispatch(bluetoothActions.setIsDeviceOsUnpairingRequired(false));
            };
            const params = { trezor, remember: true, askToUnpair };

            expect(await getWalletsAfterDisconnect(params)).toEqual(ALL_WALLETS);
        },
    );

    it.each(['A', 'B'] as const)(
        'keeps remembered device %s when it is not known which device the request is about',
        async trezor => {
            const askToUnpair = (store: Store) =>
                store.dispatch(bluetoothActions.setIsDeviceOsUnpairingRequired(true));
            const params = { trezor, remember: true, askToUnpair };

            expect(await getWalletsAfterDisconnect(params)).toEqual(ALL_WALLETS);
        },
    );
});
