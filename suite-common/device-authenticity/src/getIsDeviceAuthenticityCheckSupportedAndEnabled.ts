import type { TrezorDevice } from '@suite-common/suite-types';

import { getIsDeviceReadyForAuthenticityCheck } from './getIsDeviceReadyForAuthenticityCheck';

type IsDeviceAuthenticityCheckSupportedAndEnabledParams = {
    device: TrezorDevice | undefined;
    isDeviceAuthenticityCheckEnabled: boolean;
};

/**
 * Select whether the device supports Device Authenticity Check (DAC), and DAC is not disabled in settings.
 */
export const getIsDeviceAuthenticityCheckSupportedAndEnabled = ({
    device,
    isDeviceAuthenticityCheckEnabled,
}: IsDeviceAuthenticityCheckSupportedAndEnabledParams): boolean =>
    getIsDeviceReadyForAuthenticityCheck(device) && isDeviceAuthenticityCheckEnabled;
