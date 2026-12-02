import { type TranslationKey } from '@suite/intl';
import {
    type SignVerifyValidationError,
    isSignVerifyValidationError,
} from '@suite-common/sign-verify';

const VALIDATION_ERROR_KEYS: Record<SignVerifyValidationError, TranslationKey> = {
    required: 'TR_REQUIRED_FIELD',
    tooLong: 'TR_TOO_LONG',
    invalidHex: 'DATA_NOT_VALID_HEX',
    invalidAddress: 'TR_ADD_TOKEN_ADDRESS_NOT_VALID',
    invalidSignature: 'TR_SIGNATURE_NOT_VALID',
};

export const getValidationErrorKey = (error: string | undefined) =>
    isSignVerifyValidationError(error) ? VALIDATION_ERROR_KEYS[error] : undefined;
