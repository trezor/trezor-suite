import { type TrezorDevice } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import TrezorConnect from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';

import { DEVICE_MODULE_PREFIX } from './deviceConstants';
import { type DeviceRootState } from './deviceReducer';
import { selectDeviceByKey, selectSelectedDeviceKey } from './deviceSelectors';

type AcquireDeviceThunkParams = {
    requestedDevice?: TrezorDevice | null;
};

type AcquireDeviceThunkState = DeviceRootState;

/**
 * Reads the device features. It never asks for a passphrase, but a locked device may ask for
 * the PIN, and a THP device may ask to be paired.
 */
export const acquireDeviceThunk = createThunk<
    void,
    AcquireDeviceThunkParams,
    { state: AcquireDeviceThunkState }
>(
    `${DEVICE_MODULE_PREFIX}/acquireDeviceThunk`,
    async ({ requestedDevice }, { dispatch, getState, rejectWithValue }) => {
        const device =
            requestedDevice ?? selectDeviceByKey(getState(), selectSelectedDeviceKey(getState()));

        if (!device) {
            return rejectWithValue({ error: 'Device_NotFound' });
        }

        const response = await TrezorConnect.getFeatures({ device });

        if (!response.success) {
            if (response.error.code !== 'Device_ThpPairingTagInvalid') {
                dispatch(
                    notificationsActions.addToast({
                        type: 'acquire-error',
                        device,
                        error: response.error.message,
                    }),
                );
            }

            return rejectWithValue({ error: response.error.message });
        }
    },
);
