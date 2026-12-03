import { z } from '@trezor/zod';

/** Why a field failed validation; each network form maps it to its platform's text. */
export type SignVerifyValidationError =
    'required' | 'tooLong' | 'invalidHex' | 'invalidAddress' | 'invalidSignature';

export const validationError = (error: SignVerifyValidationError) => error;

export const requiredStringSchema = z.string().min(1, validationError('required'));
