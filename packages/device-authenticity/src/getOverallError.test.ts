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

    it('returns the serial number error when the check is required', () => {
        expect(
            getOverallError({
                results: resultsWithDifferentSerialNumbers,
                isSerialNumberCheckRequired: true,
            }),
        ).toEqual(expect.objectContaining({ overallError: 'SERIAL_NUMBER_MISMATCH' }));
    });

    it('skips the serial number check when it is not required', () => {
        expect(
            getOverallError({
                results: resultsWithoutSerialNumbers,
                isSerialNumberCheckRequired: false,
            }),
        ).toBeNull();
    });
});
