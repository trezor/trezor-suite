import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import type { DeviceAuthenticityOverallError, ResultsToValidate } from './types';
import { validateSerialNumbers } from './validateSerialNumbers';

type DeviceModel = keyof typeof PROTO.DeviceModelInternal;

type GetOverallErrorParams = {
    results: ResultsToValidate;
    expectedDeviceModel: DeviceModel;
    reportedDeviceModel: DeviceModel;
    isSerialNumberCheckRequired: boolean;
};

/**
 * Runs the checks that span all proof types, and returns the first failure.
 * Such a failure fails Device Authenticity Check as a whole, even if every individual proof is valid.
 */
export const getOverallError = ({
    results,
    expectedDeviceModel,
    reportedDeviceModel,
    isSerialNumberCheckRequired,
}: GetOverallErrorParams): DeviceAuthenticityOverallError | null => {
    if (expectedDeviceModel !== reportedDeviceModel) {
        return {
            overallError: 'DEVICE_MODEL_MISMATCH',
            overallErrorDetails: `Expected ${expectedDeviceModel}, reported ${reportedDeviceModel}`,
        };
    }

    if (isSerialNumberCheckRequired) {
        return validateSerialNumbers(results);
    }

    return null;
};
