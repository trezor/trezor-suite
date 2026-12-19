import type { VerifyAuthenticityProofResult } from './types';
import { validateSerialNumbers } from './validateSerialNumbers';

describe(validateSerialNumbers.name, () => {
    const createValidResult = (
        serialNumber: string | undefined,
    ): VerifyAuthenticityProofResult => ({
        valid: true,
        rootPubKey: 'test-root-pubkey',
        serialNumber,
    });

    const createInvalidResult = (): VerifyAuthenticityProofResult => ({
        valid: false,
        error: 'ROOT_PUBKEY_NOT_FOUND' as const,
    });

    describe('when all results have valid: false', () => {
        it('returns no error', () => {
            const optigaResult = createInvalidResult();
            const tropicResult = createInvalidResult();
            const mcuResult = createInvalidResult();

            const results = { optigaResult, tropicResult, mcuResult };
            expect(validateSerialNumbers(results)).toBeNull();
        });
    });

    describe('when some results are null', () => {
        it('returns no error when only optiga is defined', () => {
            const optigaResult = createValidResult('1234567890abcdef');

            const results = { optigaResult, tropicResult: null, mcuResult: null };
            expect(validateSerialNumbers(results)).toBeNull();
        });

        it('returns no error when optiga and tropic are defined', () => {
            const optigaResult = createValidResult('1234567890abcdef');
            const tropicResult = createValidResult('1234567890abcdef');

            const results = { optigaResult, tropicResult, mcuResult: null };
            expect(validateSerialNumbers(results)).toBeNull();
        });
    });

    describe('when any result has valid: false', () => {
        it('returns no error when tropic is invalid', () => {
            const optigaResult = createValidResult('1234567890abcdef');
            const tropicResult = createInvalidResult();
            const mcuResult = createValidResult('1234567890abcdef');

            const results = { optigaResult, tropicResult, mcuResult };
            expect(validateSerialNumbers(results)).toBeNull();
        });
        it('returns no error when mcu is invalid', () => {
            const optigaResult = createValidResult('1234567890abcdef');
            const tropicResult = createValidResult('1234567890abcdef');
            const mcuResult = createInvalidResult();

            const results = { optigaResult, tropicResult, mcuResult };
            expect(validateSerialNumbers(results)).toBeNull();
        });
        it('returns no error when both tropic and optiga are invalid', () => {
            const optigaResult = createInvalidResult();
            const tropicResult = createInvalidResult();
            const mcuResult = createValidResult('1234567890abcdef');

            const results = { optigaResult, tropicResult, mcuResult };
            expect(validateSerialNumbers(results)).toBeNull();
        });
    });

    describe('when a valid result is missing serialNumber', () => {
        it('returns SERIAL_NUMBER_MISMATCH naming the proof type', () => {
            const optigaResult = createValidResult(undefined);
            const tropicResult = createValidResult('1234567890abcdef');
            const mcuResult = createValidResult('1234567890abcdef');

            const results = { optigaResult, tropicResult, mcuResult };

            expect(validateSerialNumbers(results)).toEqual({
                overallError: 'SERIAL_NUMBER_MISMATCH',
                overallErrorDetails: 'Missing serial number: optiga',
            });
        });

        it('handles empty string serial numbers', () => {
            const optigaResult = createValidResult('1234567890abcdef');
            const tropicResult = createValidResult('');

            const results = { optigaResult, tropicResult, mcuResult: null };

            expect(validateSerialNumbers(results)).toEqual({
                overallError: 'SERIAL_NUMBER_MISMATCH',
                overallErrorDetails: 'Missing serial number: tropic',
            });
        });
    });

    describe('when serial numbers do not match', () => {
        it('returns SERIAL_NUMBER_MISMATCH naming the proof type that differs', () => {
            const optigaResult = createValidResult('1111111111111111');
            const tropicResult = createValidResult('2222222222222222');
            const mcuResult = createValidResult('1111111111111111');

            const results = { optigaResult, tropicResult, mcuResult };

            expect(validateSerialNumbers(results)).toEqual({
                overallError: 'SERIAL_NUMBER_MISMATCH',
                overallErrorDetails: 'Serial number differs from optiga: tropic',
            });
        });

        it('returns SERIAL_NUMBER_MISMATCH when optiga and tropic differ', () => {
            const optigaResult = createValidResult('aaaaaaaaaaaaaaaa');
            const tropicResult = createValidResult('bbbbbbbbbbbbbbbb');

            const results = { optigaResult, tropicResult, mcuResult: null };

            expect(validateSerialNumbers(results)).toEqual({
                overallError: 'SERIAL_NUMBER_MISMATCH',
                overallErrorDetails: 'Serial number differs from optiga: tropic',
            });
        });
    });

    describe('when all serial numbers match', () => {
        it('returns no error', () => {
            const optigaResult = createValidResult('1234567890abcdef');
            const tropicResult = createValidResult('1234567890abcdef');
            const mcuResult = createValidResult('1234567890abcdef');

            const results = { optigaResult, tropicResult, mcuResult };
            expect(validateSerialNumbers(results)).toBeNull();
        });

        it('returns no error when mcu is null', () => {
            const optigaResult = createValidResult('fedcba0987654321');
            const tropicResult = createValidResult('fedcba0987654321');

            const results = { optigaResult, tropicResult, mcuResult: null };
            expect(validateSerialNumbers(results)).toBeNull();
        });
    });
});
