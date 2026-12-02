import { MAX_LENGTH_MESSAGE, MAX_LENGTH_SIGNATURE } from '@suite-common/sign-verify';
import { type TxKeyPath } from '@suite-native/intl';
import { isHex } from '@trezor/utils';
import { narrowString, z } from '@trezor/zod';

// Validation parts a network composes into its own form schema. Each part takes the network's
// check and type, so the network still decides what its form submits.

const REQUIRED: TxKeyPath = 'forms.errors.mixed.required';
const TOO_LONG: TxKeyPath = 'forms.errors.string.max';

export const requiredStringSchema = z.string().min(1, REQUIRED);

/** The message text together with its Hex switch; its errors belong to the message field. */
export const messageSchema = z
    .object({ text: z.string(), hex: z.boolean() })
    .refine(({ text }) => text !== '', REQUIRED)
    .refine(({ text }) => text.length <= MAX_LENGTH_MESSAGE, TOO_LONG)
    .refine(
        ({ text, hex }) =>
            !hex || text === '' || isHex(text, { prefix: 'optional', allowEmpty: false }),
        'signAndVerify.hex.invalid' satisfies TxKeyPath,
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
    requiredStringSchema.pipe(
        narrowString<string, TAddress>(
            isAddress,
            'signAndVerify.address.invalid' satisfies TxKeyPath,
        ),
    );

/** A typed signature of any network: present and not longer than the device accepts. */
export const signatureSchema = requiredStringSchema.max(MAX_LENGTH_SIGNATURE, TOO_LONG);

/** A typed signature, narrowed to the network's signature type by its check. */
export const createSignatureSchema = <TSignature extends string>(
    isSignature: (value: string) => value is TSignature,
) =>
    signatureSchema.pipe(
        narrowString<string, TSignature>(
            isSignature,
            'signAndVerify.signature.invalid' satisfies TxKeyPath,
        ),
    );
