import {
    type DeviceRootState,
    selectDeviceModel,
    selectIsPortfolioTrackerDevice,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { SUPPORTS_DEVICE_AUTHENTICITY_CHECK } from './deviceAuthenticityConstants';

export const selectIsDeviceAuthenticityCheckSupported = createWeakMapSelector(
    [
        (state: DeviceRootState) =>
            selectIsPortfolioTrackerDevice(state, selectSelectedDeviceKey(state)),
        (state: DeviceRootState) => selectDeviceModel(state, selectSelectedDeviceKey(state)),
    ],
    (isPortfolioTrackerDevice, deviceModel) =>
        isPortfolioTrackerDevice ||
        (!!deviceModel && SUPPORTS_DEVICE_AUTHENTICITY_CHECK[deviceModel]),
);
