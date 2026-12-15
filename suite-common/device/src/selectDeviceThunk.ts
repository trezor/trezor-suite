import { type TrezorDevice } from '@suite-common/suite-types';
import { getSelectedDevice, isSelectedDevice, sortByTimestamp } from '@suite-common/suite-utils';
import { type Device } from '@trezor/connect';
import { isNative } from '@trezor/env-utils';
import { createThunk } from '@trezor/redux-utils';

import { deviceActions } from './deviceActions';
import { DEVICE_MODULE_PREFIX } from './deviceConstants';
import { type DeviceRootState } from './deviceReducer';
import { selectDeviceByKey, selectDevices, selectSelectedDeviceKey } from './deviceSelectors';

type SelectDeviceThunkParams = {
    device: Device | TrezorDevice | undefined;
    isNewlyConnected?: boolean;
};

type SelectDeviceThunkState = DeviceRootState;

/**
 * Called from:
 * - `@trezor/connect` events handler `handleDeviceConnect`, `handleDeviceDisconnect`
 * - from user action in `@suite-components/DeviceMenu`
 */
export const selectDeviceThunk = createThunk<
    { device: TrezorDevice | undefined },
    SelectDeviceThunkParams,
    { state: SelectDeviceThunkState }
>(
    `${DEVICE_MODULE_PREFIX}/selectDevice`,
    ({ device, isNewlyConnected }, { dispatch, getState, fulfillWithValue }) => {
        let trezorDevice: TrezorDevice | undefined;
        const devices = selectDevices(getState());
        if (device) {
            // "ts" is one of the field which distinguish Device from TrezorDevice
            // (device from connect doesn't have timestamp but suite device has)
            if ('ts' in device) {
                // requested device is a @suite TrezorDevice type. get exact instance from reducer
                trezorDevice = getSelectedDevice(device, devices);
            } else {
                // requested device is a @trezor/connect Device type
                // find all instances and select recently used
                const instances = devices.filter(d => d.path === device.path);

                trezorDevice = sortByTimestamp(instances)[0];
            }
        }

        dispatch(deviceActions.selectDevice(trezorDevice, { isNewlyConnected }));

        return fulfillWithValue({ device: trezorDevice });
    },
);

type SelectNewlyConnectedDeviceThunkState = DeviceRootState;

export const selectNewlyConnectedDeviceThunk = createThunk<
    void,
    SelectDeviceThunkParams,
    { state: SelectNewlyConnectedDeviceThunkState }
>(
    `${DEVICE_MODULE_PREFIX}/selectNewlyConnectedDevice`,
    ({ device }, { dispatch, getState, rejectWithValue }) => {
        const selectedDevice = selectDeviceByKey(getState(), selectSelectedDeviceKey(getState()));

        // Select automatically when it is the first known device (none selected), or when we
        // connected the physical device of a selected remembered wallet.
        if (
            !isNative() &&
            selectedDevice !== undefined &&
            !isSelectedDevice(selectedDevice, device)
        ) {
            return rejectWithValue('no-need-to-select');
        }

        dispatch(selectDeviceThunk({ device, isNewlyConnected: true }));
    },
);
