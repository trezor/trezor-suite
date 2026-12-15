import {
    DEVICE_MODULE_PREFIX,
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type Device } from '@trezor/connect';
import { createThunk } from '@trezor/redux-utils';

import { type SuiteRootState } from '#src/reducers/suite/suiteReducer';
import { selectRecentlyConnectedDevice } from '#src/selectors/suite/suiteSelectors';

import { setRecentlyConnectedDevicePath } from '../suite/suiteActions';

// duration to visually indicate the device as recently connected
const RECENTLY_CONNECTED_DEVICE_TIMEOUT = 5_000;

type MarkDeviceAsRecentlyConnectedThunkState = SuiteRootState & DeviceRootState;

export const markDeviceAsRecentlyConnectedThunk = createThunk<
    void,
    Device,
    { state: MarkDeviceAsRecentlyConnectedThunkState }
>(`${DEVICE_MODULE_PREFIX}/handleDeviceConnect`, (device, { dispatch, getState }) => {
    const selectedDevice = selectDeviceByKey(getState(), selectSelectedDeviceKey(getState()));

    // Do not show tooltip if it's the first device (selectedDevice undefined), or a physical device matching a currently selected remembered wallet
    if (
        selectedDevice === undefined ||
        device.path === selectedDevice.path ||
        device.id === selectedDevice.id
    ) {
        return;
    }

    // Set the Device as recently connected to show a notification in the UI, and schedule disappearance.
    // device.path preferred because we only care about current session (not persistent),
    // and the device may initially connect as unacquired before becoming acquired.
    dispatch(setRecentlyConnectedDevicePath(device.path ?? device.id ?? null));

    setTimeout(() => {
        // The device may have been disconnected, and another one connected in the meantime,
        // so ensure that timeout affects only that device for which it was scheduled.
        const deviceCurrent = selectRecentlyConnectedDevice(getState());
        const deviceWhenScheduled = device;
        if (
            deviceCurrent?.path === deviceWhenScheduled.path ||
            deviceCurrent?.id === deviceWhenScheduled.id
        ) {
            dispatch(setRecentlyConnectedDevicePath(null));
        }
    }, RECENTLY_CONNECTED_DEVICE_TIMEOUT);
});
