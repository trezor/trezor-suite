import { isTrezorDeviceWithState } from '@suite-common/device';
import { type TrezorDevice, type TrezorDeviceWithState } from '@suite-common/suite-types';

/** The device when it can sign or verify now: connected, available and with its state. */
export const toReadyDevice = (
    device: TrezorDevice | undefined,
): TrezorDeviceWithState | undefined =>
    isTrezorDeviceWithState(device) && device.connected && device.available ? device : undefined;
