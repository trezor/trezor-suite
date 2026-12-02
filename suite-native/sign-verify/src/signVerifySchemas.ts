import { createSignVerifySchemas } from '@suite-common/sign-verify';
import { type TxKeyPath } from '@suite-native/intl';

export const {
    requiredStringSchema,
    messageSchema,
    signatureSchema,
    createAddressSchema,
    createSignatureSchema,
} = createSignVerifySchemas({
    required: 'forms.errors.mixed.required',
    tooLong: 'forms.errors.string.max',
    invalidHex: 'signAndVerify.hex.invalid',
    invalidAddress: 'signAndVerify.address.invalid',
    invalidSignature: 'signAndVerify.signature.invalid',
} satisfies Record<string, TxKeyPath>);
