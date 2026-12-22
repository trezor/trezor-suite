import {
    type PersistentDeviceDataRootState,
    selectIsDeviceVisualCheckRequired,
} from '@suite-common/persistent-device-data';
import type { TrezorDevice } from '@suite-common/suite-types';

import { selectIsDeviceAuthenticityCheckRequired } from './selectIsDeviceAuthenticityCheckRequired';

/**
 * Whether Device Visual Check or Device Authenticity Check are supported, enabled, but still unfinished for the device.
 */
export const selectIsAnyDeviceCheckRequired = (
    state: PersistentDeviceDataRootState,
    device: TrezorDevice | undefined,
    isDeviceAuthenticityCheckEnabled: boolean,
): boolean =>
    selectIsDeviceVisualCheckRequired(state, device) ||
    selectIsDeviceAuthenticityCheckRequired(state, device, isDeviceAuthenticityCheckEnabled);
