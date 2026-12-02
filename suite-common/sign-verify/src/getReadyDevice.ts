import { isTrezorDeviceWithState } from '@suite-common/device';
import { type TrezorDevice, type TrezorDeviceWithState } from '@suite-common/suite-types';
import { DeviceNotConnectedError, type DeviceNotConnectedErrorType } from '@trezor/device';
import { type Result, err, ok } from '@trezor/type-utils';

/** The device when it can sign or verify now: connected, available and with its state. */
export const toReadyDevice = (
    device: TrezorDevice | undefined,
): TrezorDeviceWithState | undefined =>
    isTrezorDeviceWithState(device) && device.connected && device.available ? device : undefined;

export const getReadyDevice = (
    device: TrezorDevice | undefined,
    operation: 'signMessage' | 'verifyMessage',
): Result<TrezorDeviceWithState, DeviceNotConnectedErrorType> => {
    const readyDevice = toReadyDevice(device);

    return readyDevice
        ? ok(readyDevice)
        : err(DeviceNotConnectedError(`Device not connected: ${operation}`));
};
