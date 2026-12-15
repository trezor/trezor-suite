import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import TrezorConnect from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';

import { type DeviceLockRootState, selectIsDeviceLocked } from './deviceSelectors';

const DEVICE_MODULE_PREFIX = '@suite';

/**
 * Connect call to rerun FW authenticity checks (getFeatures used as the most basic no-op device call).
 */
type RerunFwAuthenticityChecksThunkState = DeviceRootState & DeviceLockRootState;

export const rerunFwAuthenticityChecksThunk = createThunk<
    void,
    void,
    { state: RerunFwAuthenticityChecksThunkState }
>(`${DEVICE_MODULE_PREFIX}/rerunFwAuthenticityChecksThunk`, (_, { getState }) => {
    const device = selectDeviceByKey(getState(), selectSelectedDeviceKey(getState()));
    if (device === undefined) return;
    if (selectIsDeviceLocked(getState())) return;
    void TrezorConnect.getFeatures({ device: { path: device.path } });
});
