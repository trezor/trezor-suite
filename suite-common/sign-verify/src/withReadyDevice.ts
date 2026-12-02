import { type TrezorDevice, type TrezorDeviceWithState } from '@suite-common/suite-types';
import { type DeviceNotConnectedErrorType } from '@trezor/device';
import { type Result } from '@trezor/type-utils';

import { getReadyDevice } from './getReadyDevice';

export const withReadyDevice = async <TPayload, TError>(
    device: TrezorDevice | undefined,
    operation: 'signMessage' | 'verifyMessage',
    run: (readyDevice: TrezorDeviceWithState) => Promise<Result<TPayload, TError>>,
): Promise<Result<TPayload, TError | DeviceNotConnectedErrorType>> => {
    const readyDeviceResult = getReadyDevice(device, operation);

    if (!readyDeviceResult.success) {
        return readyDeviceResult;
    }

    return await run(readyDeviceResult.payload);
};
