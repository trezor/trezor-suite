import type { DeviceAuthenticityOverallError, ResultsToValidate } from './types';
import { validateSerialNumbers } from './validateSerialNumbers';

type GetOverallErrorParams = {
    results: ResultsToValidate;
    isSerialNumberCheckRequired: boolean;
};

/**
 * Runs the checks that span all proof types, and returns the first failure.
 * Such a failure fails Device Authenticity Check as a whole, even if every individual proof is valid.
 */
export const getOverallError = ({
    results,
    isSerialNumberCheckRequired,
}: GetOverallErrorParams): DeviceAuthenticityOverallError | null => {
    if (isSerialNumberCheckRequired) {
        return validateSerialNumbers(results);
    }

    return null;
};
