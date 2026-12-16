import type {
    DeviceAuthenticityOverallError,
    ProofType,
    ResultsToValidate,
    VerifyAuthenticityProofResult,
} from './types';

type ProofTypeResult = {
    proofType: ProofType;
    result: VerifyAuthenticityProofResult;
};

const getAvailableProofTypeResults = ({
    optigaResult,
    tropicResult,
    mcuResult,
}: ResultsToValidate): ProofTypeResult[] => {
    const proofTypeResults: Array<[ProofType, VerifyAuthenticityProofResult | null]> = [
        ['optiga', optigaResult],
        ['tropic', tropicResult],
        ['mcu', mcuResult],
    ];

    return proofTypeResults.flatMap(([proofType, result]) =>
        result ? [{ proofType, result }] : [],
    );
};

/**
 * Validates that all available proof types carry the same serial number.
 * Assumption: if any of the result is null, it's only because the device doesn't support the method
 * (see connect authenticateDevice: if device is capable but omits result, it returns failure with RESPONSE_PAYLOAD_MISSING).
 * The details name only the proof types, never the serial numbers, which are confidential.
 */
export const validateSerialNumbers = (
    results: ResultsToValidate,
): DeviceAuthenticityOverallError | null => {
    const availableProofTypeResults = getAvailableProofTypeResults(results);

    // If any proof has failed, DAC has already failed as a whole, and its serial number is not verified.
    if (availableProofTypeResults.some(({ result }) => !result.valid)) return null;

    const proofTypesWithoutSerialNumber = availableProofTypeResults
        .filter(({ result }) => !result.serialNumber)
        .map(({ proofType }) => proofType);

    if (proofTypesWithoutSerialNumber.length > 0) {
        return {
            overallError: 'SERIAL_NUMBER_MISMATCH',
            overallErrorDetails: `Missing serial number: ${proofTypesWithoutSerialNumber.join(', ')}`,
        };
    }

    const optigaSerialNumber = results.optigaResult.serialNumber;
    const proofTypesWithDifferentSerialNumber = availableProofTypeResults
        .filter(({ result }) => result.serialNumber !== optigaSerialNumber)
        .map(({ proofType }) => proofType);
    if (proofTypesWithDifferentSerialNumber.length > 0) {
        return {
            overallError: 'SERIAL_NUMBER_MISMATCH',
            overallErrorDetails: `Serial number differs from optiga: ${proofTypesWithDifferentSerialNumber.join(', ')}`,
        };
    }

    return null;
};
