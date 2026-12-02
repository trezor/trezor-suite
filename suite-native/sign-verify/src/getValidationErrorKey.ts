import {
    type SignVerifyValidationError,
    isSignVerifyValidationError,
} from '@suite-common/sign-verify';
import { type TxKeyPath } from '@suite-native/intl';

const VALIDATION_ERROR_KEYS: Record<SignVerifyValidationError, TxKeyPath> = {
    required: 'forms.errors.mixed.required',
    tooLong: 'forms.errors.string.max',
    invalidHex: 'signAndVerify.hex.invalid',
    invalidAddress: 'signAndVerify.address.invalid',
    invalidSignature: 'signAndVerify.signature.invalid',
};

export const getValidationErrorKey = (error: string | undefined) =>
    isSignVerifyValidationError(error) ? VALIDATION_ERROR_KEYS[error] : undefined;
