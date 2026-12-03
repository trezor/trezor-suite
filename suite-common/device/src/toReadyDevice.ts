import { type TrezorDevice, type TrezorDeviceWithState } from '@suite-common/suite-types';

import { isTrezorDeviceWithState } from './deviceUtils';

/** The device when it can take a call now: connected, available and with its state. */
export const toReadyDevice = (
    device: TrezorDevice | undefined,
): TrezorDeviceWithState | undefined =>
    isTrezorDeviceWithState(device) && device.connected && device.available ? device : undefined;
