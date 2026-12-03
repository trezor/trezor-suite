import { isArrayMember } from '@trezor/utils';
import { z } from '@trezor/zod';

export const SIGN_VERIFY_VALIDATION_ERRORS = [
    'required',
    'tooLong',
    'invalidHex',
    'invalidAddress',
    'invalidSignature',
] as const;

/** Why a field failed validation; each platform maps it to its own text. */
export type SignVerifyValidationError = (typeof SIGN_VERIFY_VALIDATION_ERRORS)[number];

// The form library hands the error back as the message string it was given.
export const isSignVerifyValidationError = (
    error: string | undefined,
): error is SignVerifyValidationError =>
    error !== undefined && isArrayMember(error, SIGN_VERIFY_VALIDATION_ERRORS);

export const validationError = (error: SignVerifyValidationError) => error;

export const requiredStringSchema = z.string().min(1, validationError('required'));
