import { type TranslationKey } from '@suite/intl';
import { createSignVerifySchemas } from '@suite-common/sign-verify';

export const {
    requiredStringSchema,
    messageSchema,
    signatureSchema,
    createAddressSchema,
    createSignatureSchema,
} = createSignVerifySchemas({
    required: 'TR_REQUIRED_FIELD',
    tooLong: 'TR_TOO_LONG',
    invalidHex: 'DATA_NOT_VALID_HEX',
    invalidAddress: 'TR_ADD_TOKEN_ADDRESS_NOT_VALID',
    invalidSignature: 'TR_SIGNATURE_NOT_VALID',
} satisfies Record<string, TranslationKey>);
