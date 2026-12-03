import { Translation, type TranslationKey } from '@suite/intl';
import { type SignVerifyValidationError } from '@suite-common/sign-verify';

const getErrorKey = (error: SignVerifyValidationError): TranslationKey => {
    switch (error) {
        case 'required':
            return 'TR_REQUIRED_FIELD';
        case 'tooLong':
            return 'TR_TOO_LONG';
        case 'invalidHex':
            return 'DATA_NOT_VALID_HEX';
        case 'invalidAddress':
            return 'TR_ADD_TOKEN_ADDRESS_NOT_VALID';
        case 'invalidSignature':
            return 'TR_SIGNATURE_NOT_VALID';
    }
};

/** Translates the field error a Sign & Verify form reported; the form library hands back the schema's code as the message. */
export const renderSignVerifyError = (error?: { message?: string }) =>
    error && <Translation id={getErrorKey(error.message as SignVerifyValidationError)} />;
