import {
    type DeviceRootState,
    deviceActions,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { createThunk } from '@trezor/redux-utils';

const NATIVE_FIRMWARE_MODULE_PREFIX = 'nativeFirmware';

type SetTemporaryRememberedDeviceThunkPayload = { temporaryRemember: boolean };

type SetTemporaryRememberedDeviceThunkState = DeviceRootState;

export const setTemporaryRememberedDeviceThunk = createThunk<
    void,
    SetTemporaryRememberedDeviceThunkPayload,
    { rejectValue: string; state: SetTemporaryRememberedDeviceThunkState }
>(
    `${NATIVE_FIRMWARE_MODULE_PREFIX}/setTemporaryRememberedDevice`,
    ({ temporaryRemember }, { getState, rejectWithValue, dispatch }) => {
        // The firmware installation reboots the device, so the cleanup follows the selection.
        const device = selectDeviceByKey(getState(), selectSelectedDeviceKey(getState()));
        if (!device) {
            return rejectWithValue('Device not found');
        }

        dispatch(
            deviceActions.setTemporaryRememberedDevice({
                device,
                temporaryRemember,
            }),
        );

        // if the device is not connected and it was remembered only temporarily, we need to forget it
        if (!device.connected && device.temporaryRemember && !temporaryRemember) {
            dispatch(deviceActions.forgetDevice({ device }));
        }

        return;
    },
);
