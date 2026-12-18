import { type SignVerifyValidationError } from '@suite-common/sign-verify';
import { type TxKeyPath } from '@suite-native/intl';

const getErrorKey = (error: SignVerifyValidationError): TxKeyPath => {
    switch (error) {
        case 'required':
            return 'forms.errors.mixed.required';
        case 'tooLong':
            return 'forms.errors.string.max';
        case 'invalidHex':
            return 'signAndVerify.hex.invalid';
        case 'invalidAddress':
            return 'signAndVerify.address.invalid';
        case 'invalidSignature':
            return 'signAndVerify.signature.invalid';
    }
};

/** The translation of the field error a Sign & Verify form reported; the form library hands back the schema's code as the message. */
export const getSignVerifyErrorKey = (error?: { message?: string }) =>
    error && getErrorKey(error.message as SignVerifyValidationError);
