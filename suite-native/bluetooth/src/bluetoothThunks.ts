import {
    BLUETOOTH_PREFIX,
    type ForgetBluetoothDeviceThunkParams,
    bluetoothActions,
} from '@suite-common/bluetooth';
import { createThunk } from '@trezor/redux-utils';

export const forgetBluetoothDeviceThunk = createThunk<void, ForgetBluetoothDeviceThunkParams, void>(
    `${BLUETOOTH_PREFIX}/forgetBluetoothDevice`,
    ({ bluetoothId, isOsUnpairingFinished }, { dispatch }) => {
        dispatch(
            bluetoothActions.setIsDeviceOsUnpairingRequired(!isOsUnpairingFinished, {
                bluetoothId,
            }),
        );
    },
);
