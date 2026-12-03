import { narrowString } from '@trezor/zod';

import { requiredStringSchema, validationError } from './signVerifyValidation';

export const MAX_LENGTH_SIGNATURE = 255;

/** A typed signature of any network: present and not longer than the device accepts. */
export const signatureSchema = requiredStringSchema.max(
    MAX_LENGTH_SIGNATURE,
    validationError('tooLong'),
);

/** A typed signature, narrowed to the network's signature type by its check. */
export const createSignatureSchema = <TSignature extends string>(
    isSignature: (value: string) => value is TSignature,
) =>
    signatureSchema.pipe(
        narrowString<string, TSignature>(isSignature, validationError('invalidSignature')),
    );
