import { getOverallError } from './getOverallError';
import type { ResultsToValidate } from './types';

describe(getOverallError.name, () => {
    const resultsWithDifferentSerialNumbers: ResultsToValidate = {
        optigaResult: { valid: true, rootPubKey: 'test-root-pubkey', serialNumber: 'aaaa' },
        tropicResult: { valid: true, rootPubKey: 'test-root-pubkey', serialNumber: 'bbbb' },
        mcuResult: null,
    };

    const resultsWithoutSerialNumbers: ResultsToValidate = {
        optigaResult: { valid: true, rootPubKey: 'test-root-pubkey' },
        tropicResult: null,
        mcuResult: null,
    };

    it('returns no error when the models match and the serial number check is not required', () => {
        expect(
            getOverallError({
                results: resultsWithoutSerialNumbers,
                expectedDeviceModel: 'T3T1',
                reportedDeviceModel: 'T3T1',
                isSerialNumberCheckRequired: false,
            }),
        ).toBeNull();
    });

    it('returns the model error when the reported model differs from the expected one', () => {
        expect(
            getOverallError({
                results: resultsWithoutSerialNumbers,
                expectedDeviceModel: 'T3T1',
                reportedDeviceModel: 'T3W1',
                isSerialNumberCheckRequired: false,
            }),
        ).toEqual({
            overallError: 'DEVICE_MODEL_MISMATCH',
            overallErrorDetails: 'Expected T3T1, reported T3W1',
        });
    });

    it('returns the model error first, when the serial numbers differ as well', () => {
        expect(
            getOverallError({
                results: resultsWithDifferentSerialNumbers,
                expectedDeviceModel: 'T3T1',
                reportedDeviceModel: 'T3W1',
                isSerialNumberCheckRequired: true,
            }),
        ).toEqual(expect.objectContaining({ overallError: 'DEVICE_MODEL_MISMATCH' }));
    });

    it('returns the serial number error when the check is required', () => {
        expect(
            getOverallError({
                results: resultsWithDifferentSerialNumbers,
                expectedDeviceModel: 'T3W1',
                reportedDeviceModel: 'T3W1',
                isSerialNumberCheckRequired: true,
            }),
        ).toEqual(expect.objectContaining({ overallError: 'SERIAL_NUMBER_MISMATCH' }));
    });
});
