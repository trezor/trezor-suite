import { isHex } from '@trezor/utils';
import { narrowString, z } from '@trezor/zod';

import { MAX_LENGTH_MESSAGE, MAX_LENGTH_SIGNATURE } from './signVerifyConstants';

/** The platform's translation keys for the validation errors. */
export type SignVerifySchemaMessages = {
    required: string;
    tooLong: string;
    invalidHex: string;
    invalidAddress: string;
    invalidSignature: string;
};

/** The message text together with its Hex switch, as the message field edits it. */
export type SignVerifyMessageValue = {
    text: string;
    hex: boolean;
};

/** Submits the message text and its Hex switch as the separate `message` and `hex` the device takes. */
export const flattenMessage = <TValues extends { message: SignVerifyMessageValue }>({
    message: { text, hex },
    ...values
}: TValues) => ({ ...values, message: text, hex });

/**
 * Validation parts a network composes into its own form schema. Each part takes the network's
 * check and type, so the network still decides what its form submits.
 */
export const createSignVerifySchemas = (messages: SignVerifySchemaMessages) => {
    const requiredStringSchema = z.string().min(1, messages.required);

    // The message errors belong to the message field.
    const messageSchema = z
        .object({ text: z.string(), hex: z.boolean() })
        .refine(({ text }) => text !== '', messages.required)
        .refine(({ text }) => text.length <= MAX_LENGTH_MESSAGE, messages.tooLong)
        .refine(
            ({ text, hex }) =>
                !hex || text === '' || isHex(text, { prefix: 'optional', allowEmpty: false }),
            messages.invalidHex,
        );

    const signatureSchema = requiredStringSchema.max(MAX_LENGTH_SIGNATURE, messages.tooLong);

    return {
        requiredStringSchema,
        messageSchema,
        signatureSchema,
        createAddressSchema: <TAddress extends string>(
            isAddress: (value: string) => value is TAddress,
        ) =>
            requiredStringSchema.pipe(
                narrowString<string, TAddress>(isAddress, messages.invalidAddress),
            ),
        createSignatureSchema: <TSignature extends string>(
            isSignature: (value: string) => value is TSignature,
        ) =>
            signatureSchema.pipe(
                narrowString<string, TSignature>(isSignature, messages.invalidSignature),
            ),
    };
};
