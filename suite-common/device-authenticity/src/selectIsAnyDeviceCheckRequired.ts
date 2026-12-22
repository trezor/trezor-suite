import {
    type PersistentDeviceDataRootState,
    selectDeviceNeedsManualCheck,
} from '@suite-common/persistent-device-data';
import type { TrezorDevice } from '@suite-common/suite-types';

import { selectIsDeviceAuthenticityCheckRequired } from './selectIsDeviceAuthenticityCheckRequired';

/**
 * Whether Manual Device Check (MDC) or DAC are supported, enabled, but still unfinished for the device.
 */
export const selectIsAnyDeviceCheckRequired = (
    state: PersistentDeviceDataRootState,
    device: TrezorDevice | undefined,
    isDeviceAuthenticityCheckEnabled: boolean,
): boolean =>
    selectDeviceNeedsManualCheck(state, device) ||
    selectIsDeviceAuthenticityCheckRequired(state, device, isDeviceAuthenticityCheckEnabled);
