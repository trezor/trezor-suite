import type { DeviceIdentity } from '@trezor/connect-common';
import { DeviceNotConnectedError, type DeviceNotConnectedErrorType } from '@trezor/device';
import { type Result, err } from '@trezor/type-utils';

/** Runs the device call only with a ready device; without one it fails as not connected. */
export const withReadyDevice = async <TPayload, TError>(
    device: DeviceIdentity | undefined,
    operation: 'signMessage' | 'verifyMessage',
    run: (readyDevice: DeviceIdentity) => Promise<Result<TPayload, TError>>,
): Promise<Result<TPayload, TError | DeviceNotConnectedErrorType>> => {
    if (device === undefined) {
        return err(DeviceNotConnectedError(`Device not connected: ${operation}`));
    }

    return await run(device);
};
