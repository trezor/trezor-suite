import { type TranslationKey } from '@suite/intl';
import { MAX_LENGTH_MESSAGE } from '@suite-common/sign-verify';
import { isHex } from '@trezor/utils';
import { narrowString, z } from '@trezor/zod';

// Validation parts a network composes into its own form schema. Each part takes the network's
// check and type, so the network still decides what its form submits.

const REQUIRED: TranslationKey = 'TR_REQUIRED_FIELD';

export const requiredStringSchema = z.string().min(1, REQUIRED);

/** The message text together with its Hex switch; its errors belong to the message field. */
export const messageSchema = z
    .object({ text: z.string(), hex: z.boolean() })
    .refine(({ text }) => text !== '', REQUIRED)
    .refine(({ text }) => text.length <= MAX_LENGTH_MESSAGE, 'TR_TOO_LONG' satisfies TranslationKey)
    .refine(
        ({ text, hex }) =>
            !hex || text === '' || isHex(text, { prefix: 'optional', allowEmpty: false }),
        'DATA_NOT_VALID_HEX' satisfies TranslationKey,
    );

export type SignVerifyMessageValue = z.infer<typeof messageSchema>;

/** Submits the message text and its Hex switch as the separate `message` and `hex` the device takes. */
export const flattenMessage = <TValues extends { message: SignVerifyMessageValue }>({
    message: { text, hex },
    ...values
}: TValues) => ({ ...values, message: text, hex });

/** A typed address, narrowed to the network's address type by its validator. */
export const createAddressSchema = <TAddress extends string>(
    isAddress: (value: string) => value is TAddress,
) =>
    narrowString<string, TAddress>(
        isAddress,
        'TR_ADD_TOKEN_ADDRESS_NOT_VALID' satisfies TranslationKey,
    );

/** A typed signature, narrowed to the network's signature type by its check. */
export const createSignatureSchema = <TSignature extends string>(
    isSignature: (value: string) => value is TSignature,
) =>
    requiredStringSchema.pipe(
        narrowString<string, TSignature>(
            isSignature,
            'TR_SIGNATURE_NOT_VALID' satisfies TranslationKey,
        ),
    );
