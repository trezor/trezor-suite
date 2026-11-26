import { type PayloadAction } from '@reduxjs/toolkit';

import {
    type BluetoothReducerDeps,
    type BluetoothState,
    prepareBluetoothReducerCreator,
    prepareInitialState,
} from '@suite-common/bluetooth';
import { deviceActions } from '@suite-common/device';
import { createSliceWithExtraDeps } from '@trezor/redux-utils';

import { type DesktopBluetoothDevice } from './DesktopBluetoothDevice';

export type BluetoothInitStatus = 'initializing' | 'ready' | 'failed';

export type DesktopBluetoothState = BluetoothState<DesktopBluetoothDevice> & {
    // Lifecycle of the desktop bluetooth helper. Consumers must not talk to `bluetoothIpc` until it
    // is 'ready'; 'failed' is retryable through `bluetooth.init()`.
    initStatus: BluetoothInitStatus;
    // When we get an update that KnownDevice appeared, we start auto-connecting to it.
    // But there may be other updates before the connection is done, and we want to skip them
    // during the connection process.
    //
    // This indicates that suite initiated connection to the device. In contrast with:
    // { type: 'connecting' } in the DeviceBluetoothConnectionStatus which indicates
    // the state of the Bluetooth connection itself.
    connectingDeviceIds: string[];

    // When the device is being unpaired (manual Erase Bonds or Wipe Device),
    // it may take some time. During that time, the Device is already disconnected,
    // but the user needs to be notified that something is happening.
    isUnpairingDevice: boolean;

    // Flag to display Modal to instruct the user to open bluetooth settings and pair manually
    isManualPairingRequired: boolean;
};

export const initialDesktopBluetoothState: DesktopBluetoothState = {
    ...prepareInitialState<DesktopBluetoothDevice>(),
    initStatus: 'initializing',
    connectingDeviceIds: [],
    isUnpairingDevice: false,
    isManualPairingRequired: false,
};

export type WithBluetoothRootState = {
    bluetooth: DesktopBluetoothState;
};

const bluetoothSlice = createSliceWithExtraDeps({
    name: 'bluetooth',
    initialState: initialDesktopBluetoothState,
    reducers: {
        startConnectingBluetoothDevice: (
            state: DesktopBluetoothState,
            { payload: { deviceId } }: PayloadAction<{ deviceId: string }>,
        ) => {
            state.connectingDeviceIds.push(deviceId);
        },
        stopConnectingBluetoothDevice: (
            state: DesktopBluetoothState,
            { payload: { deviceId } }: PayloadAction<{ deviceId: string }>,
        ) => {
            state.connectingDeviceIds = state.connectingDeviceIds.filter(id => id !== deviceId);
        },
        setIsUnpairingDevice: (
            state: DesktopBluetoothState,
            { payload: { isUnpairing } }: PayloadAction<{ isUnpairing: boolean }>,
        ) => {
            state.isUnpairingDevice = isUnpairing;
        },
        setBluetoothDeviceNeedsManualPairing: (
            state: DesktopBluetoothState,
            { payload }: PayloadAction<boolean>,
        ) => {
            state.isManualPairingRequired = payload;
        },
        setBluetoothInitStatus: (
            state: DesktopBluetoothState,
            { payload }: PayloadAction<BluetoothInitStatus>,
        ) => {
            state.initStatus = payload;
        },
    },
    extraReducers: (builder, extra: BluetoothReducerDeps) => {
        const commonReducer = prepareBluetoothReducerCreator<DesktopBluetoothDevice>()(extra);

        builder
            .addCase(deviceActions.deviceDisconnect, (state, action) => {
                commonReducer(state, action);

                state.knownDevices = state.knownDevices.map(device => {
                    if (device.deviceId === action.payload.id) {
                        device.connectionStatus = {
                            type: 'disconnected',
                        };
                    }

                    return device;
                });
            })
            .addDefaultCase((state, action) => {
                commonReducer(state, action);
            });
    },
});

export const desktopBluetoothActions = bluetoothSlice.actions;
export const {
    startConnectingBluetoothDevice,
    stopConnectingBluetoothDevice,
    setIsUnpairingDevice,
    setBluetoothDeviceNeedsManualPairing,
    setBluetoothInitStatus,
} = desktopBluetoothActions;

export const prepareDesktopBluetoothReducer = bluetoothSlice.prepareReducer;
