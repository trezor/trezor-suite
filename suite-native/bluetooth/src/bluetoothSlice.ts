import { type PayloadAction } from '@reduxjs/toolkit';

import {
    type BluetoothReducerDeps,
    type BluetoothState,
    prepareBluetoothReducerCreator,
    prepareInitialState,
} from '@suite-common/bluetooth';
import { createSliceWithExtraDeps } from '@trezor/redux-utils';

import { type BluetoothDevice, type BluetoothPermissionStatus } from './types';

export type NativeBluetoothState = BluetoothState<BluetoothDevice> & {
    isManagerActive: boolean;
    permissionStatus: BluetoothPermissionStatus;
};

export type NativeBluetoothRootState = {
    bluetooth: NativeBluetoothState;
};

export const bluetoothInitialState: NativeBluetoothState = {
    ...prepareInitialState<BluetoothDevice>(),
    isManagerActive: false,
    permissionStatus: 'unavailable',
};

const bluetoothSlice = createSliceWithExtraDeps({
    name: 'bluetooth',
    initialState: bluetoothInitialState,
    reducers: {
        setIsManagerActive: (state, { payload }: PayloadAction<boolean>) => {
            state.isManagerActive = payload;
        },
        updatePermissionStatus: (state, { payload }: PayloadAction<BluetoothPermissionStatus>) => {
            // do not allow already stored 'blocked' to be overwritten with 'denied' on Android
            // https://github.com/zoontek/react-native-permissions/blob/3.6.0/README.md#android-flow
            if (state.permissionStatus !== 'blocked' || payload !== 'denied') {
                state.permissionStatus = payload;
            }
        },
    },
    extraReducers: (builder, extra: BluetoothReducerDeps) => {
        const commonReducer = prepareBluetoothReducerCreator<BluetoothDevice>()(extra);
        builder.addDefaultCase((state, action) => {
            commonReducer(state, action);
        });
    },
});

export const { setIsManagerActive, updatePermissionStatus } = bluetoothSlice.actions;
export const prepareBluetoothReducer = bluetoothSlice.prepareReducer;
