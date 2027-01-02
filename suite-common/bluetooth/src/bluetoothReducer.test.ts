import { combineReducers } from '@reduxjs/toolkit';

import { deviceActions } from '@suite-common/device';
import type { TrezorDevice } from '@suite-common/suite-types';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Device, asBluetoothDeviceId } from '@trezor/connect';
import { DeviceModelInternal } from '@trezor/device-utils';
import { mockActionType } from '@trezor/redux-utils/mocks';

import { bluetoothActions } from './bluetoothActions';
import { prepareBluetoothReducerCreator, prepareInitialState } from './bluetoothReducer';
import { type WithBluetoothState } from './bluetoothSelectors';
import type { BluetoothDeviceCommon, BluetoothManufacturerData } from './types';

const manufacturerData: BluetoothManufacturerData = {
    deviceModel: DeviceModelInternal.T3W1,
    deviceColor: 0,
    filterPolicy: undefined,
};

const bluetoothReducer = prepareBluetoothReducerCreator<BluetoothDeviceCommon>()({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

const reducer = combineReducers({ bluetooth: bluetoothReducer });

const initialState = prepareInitialState();

const pairingDeviceA: BluetoothDeviceCommon = {
    id: asBluetoothDeviceId('A'),
    manufacturerData,
    name: 'Trezor A',
    lastUpdatedTimestamp: 1,
    connectionStatus: { type: 'pairing' },
};

const disconnectedDeviceB: BluetoothDeviceCommon = {
    id: asBluetoothDeviceId('B'),
    manufacturerData,
    name: 'Trezor B',
    lastUpdatedTimestamp: 2,
    connectionStatus: { type: 'disconnected' },
};

const pairingErrorDevice: BluetoothDeviceCommon = {
    id: asBluetoothDeviceId('pairing-error'),
    manufacturerData,
    name: 'Trezor Pairing Error',
    lastUpdatedTimestamp: 1,
    connectionStatus: { type: 'pairing-error', error: "Can't pair this device" },
};

describe('bluetoothReducer', () => {
    it('sets the bluetooth adapter as enabled/disabled when powered/unpowered', () => {
        const { store } = createTestCompositionRoot<
            void,
            WithBluetoothState<BluetoothDeviceCommon>
        >({
            reducer,
            preloadedState: { bluetooth: initialState },
        }).services;

        expect(store.getState().bluetooth.adapterStatus).toEqual('unknown');
        store.dispatch(bluetoothActions.adapterEventAction({ status: 'enabled' }));
        expect(store.getState().bluetooth.adapterStatus).toEqual('enabled');
        store.dispatch(bluetoothActions.adapterEventAction({ status: 'disabled' }));
        expect(store.getState().bluetooth.adapterStatus).toEqual('disabled');
    });

    it('changes the status of the given device during pairing process', () => {
        const { store } = createTestCompositionRoot<
            void,
            WithBluetoothState<BluetoothDeviceCommon>
        >({
            reducer,
            preloadedState: {
                bluetooth: { ...initialState, nearbyDevices: [pairingDeviceA] },
            },
        }).services;

        store.dispatch(
            bluetoothActions.deviceUpdateAction({
                device: {
                    ...pairingDeviceA,
                    connectionStatus: { type: 'pairing', pin: '12345' },
                },
            }),
        );
        expect(store.getState().bluetooth.nearbyDevices).toEqual([
            {
                ...pairingDeviceA,
                connectionStatus: { type: 'pairing', pin: '12345' },
            },
        ]);
    });

    it('updates and removes known devices', () => {
        const { store } = createTestCompositionRoot<
            void,
            WithBluetoothState<BluetoothDeviceCommon>
        >({
            reducer,
            preloadedState: { bluetooth: initialState },
        }).services;

        const knownDeviceToAdd: BluetoothDeviceCommon[] = [pairingDeviceA, disconnectedDeviceB];

        store.dispatch(
            bluetoothActions.knownDevicesUpdateAction({ knownDevices: knownDeviceToAdd }),
        );
        expect(store.getState().bluetooth.knownDevices).toEqual(knownDeviceToAdd);

        store.dispatch(bluetoothActions.removeKnownDeviceAction({ id: asBluetoothDeviceId('A') }));

        expect(store.getState().bluetooth.knownDevices).toEqual([disconnectedDeviceB]);
    });

    it('removes device from nearbyDevices when the device is disconnected by TrezorConnect', () => {
        const { store } = createTestCompositionRoot<
            void,
            WithBluetoothState<BluetoothDeviceCommon>
        >({
            reducer,
            preloadedState: {
                bluetooth: { ...initialState, nearbyDevices: [pairingDeviceA] },
            },
        }).services;

        const trezorDevice: Pick<TrezorDevice, 'descriptor'> = {
            descriptor: { apiType: 'bluetooth', id: 'A' },
        };

        store.dispatch(deviceActions.deviceDisconnect(trezorDevice as TrezorDevice));
        expect(store.getState().bluetooth.nearbyDevices).toEqual([]);
    });

    it('stores a device in `knownDevices` when device is connected by TrezorConnect', () => {
        const nearbyDevice: BluetoothDeviceCommon = {
            ...pairingDeviceA,
            connectionStatus: { type: 'connected' },
        };

        const { store } = createTestCompositionRoot<
            void,
            WithBluetoothState<BluetoothDeviceCommon>
        >({
            reducer,
            preloadedState: {
                bluetooth: { ...initialState, nearbyDevices: [nearbyDevice] },
            },
        }).services;

        const trezorDevice: Pick<Device, 'descriptor'> = {
            descriptor: { apiType: 'bluetooth', id: 'A' },
        };

        store.dispatch(
            deviceActions.connectDevice({
                device: trezorDevice as Device,
            }),
        );
        expect(store.getState().bluetooth.knownDevices).toEqual([nearbyDevice]);
    });

    it('filters the error device from nearbyDevices, odds the other', () => {
        const { store } = createTestCompositionRoot<
            void,
            WithBluetoothState<BluetoothDeviceCommon>
        >({
            reducer,
            preloadedState: { bluetooth: initialState },
        }).services;

        const nearbyDevices: BluetoothDeviceCommon[] = [pairingErrorDevice, pairingDeviceA];

        store.dispatch(bluetoothActions.nearbyDevicesUpdateAction({ nearbyDevices }));
        expect(store.getState().bluetooth.nearbyDevices).toEqual([pairingDeviceA]);
    });

    it('skips the connection modal only when no pending OS unpairing needs it', () => {
        const { store } = createTestCompositionRoot<
            void,
            WithBluetoothState<BluetoothDeviceCommon>
        >({
            reducer,
            preloadedState: { bluetooth: initialState },
        }).services;

        const requireOsUnpairing = (skipToggleModalConnection: boolean) => {
            store.dispatch(
                bluetoothActions.setIsDeviceOsUnpairingRequired(true, {
                    skipToggleModalConnection,
                }),
            );

            return store.getState().bluetooth.isDeviceOsUnpairingRequired
                ?.skipToggleModalConnection;
        };

        expect(requireOsUnpairing(true)).toBe(true);
        expect(requireOsUnpairing(false)).toBe(false);
        expect(requireOsUnpairing(true)).toBe(false);

        store.dispatch(bluetoothActions.setIsDeviceOsUnpairingRequired(false));
        expect(store.getState().bluetooth.isDeviceOsUnpairingRequired).toBeNull();
        expect(requireOsUnpairing(true)).toBe(true);
    });
});
