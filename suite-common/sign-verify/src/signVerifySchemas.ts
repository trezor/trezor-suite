import { isArrayMember, isHex } from '@trezor/utils';
import { narrowString, z } from '@trezor/zod';

import { MAX_LENGTH_MESSAGE, MAX_LENGTH_SIGNATURE } from './signVerifyConstants';

export const SIGN_VERIFY_VALIDATION_ERRORS = [
    'required',
    'tooLong',
    'invalidHex',
    'invalidAddress',
    'invalidSignature',
] as const;

/** Why a field failed validation; each platform maps it to its own text. */
export type SignVerifyValidationError = (typeof SIGN_VERIFY_VALIDATION_ERRORS)[number];

// The form library hands the error back as the message string it was given.
export const isSignVerifyValidationError = (
    error: string | undefined,
): error is SignVerifyValidationError =>
    error !== undefined && isArrayMember(error, SIGN_VERIFY_VALIDATION_ERRORS);

const validationError = (error: SignVerifyValidationError) => error;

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

// Validation parts a network composes into its own form schema. Each part takes the network's
// check and type, so the network still decides what its form submits.

export const requiredStringSchema = z.string().min(1, validationError('required'));

/** The message text and its Hex switch; its errors belong to the message field. */
export const messageSchema = z
    .object({ text: z.string(), hex: z.boolean() })
    .refine(({ text }) => text !== '', validationError('required'))
    .refine(({ text }) => text.length <= MAX_LENGTH_MESSAGE, validationError('tooLong'))
    .refine(
        ({ text, hex }) =>
            !hex || text === '' || isHex(text, { prefix: 'optional', allowEmpty: false }),
        validationError('invalidHex'),
    );

/** A typed signature of any network: present and not longer than the device accepts. */
export const signatureSchema = requiredStringSchema.max(
    MAX_LENGTH_SIGNATURE,
    validationError('tooLong'),
);

/** A typed address, narrowed to the network's address type by its validator. */
export const createAddressSchema = <TAddress extends string>(
    isAddress: (value: string) => value is TAddress,
) =>
    requiredStringSchema.pipe(
        narrowString<string, TAddress>(isAddress, validationError('invalidAddress')),
    );

/** A typed signature, narrowed to the network's signature type by its check. */
export const createSignatureSchema = <TSignature extends string>(
    isSignature: (value: string) => value is TSignature,
) =>
    signatureSchema.pipe(
        narrowString<string, TSignature>(isSignature, validationError('invalidSignature')),
    );

/** The picked derivation path, narrowed to the network's path type; nothing picked is `required`. */
export const createPathSchema = <TValue extends string, TPath extends TValue>(
    isPath: (value: TValue) => value is TPath,
) => narrowString<TValue, TPath>(isPath, validationError('required'));
