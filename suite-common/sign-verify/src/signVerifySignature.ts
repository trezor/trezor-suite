import { withChecks, z } from '@trezor/zod';

import { isFilled } from './signVerifyValidation';

export const MAX_LENGTH_SIGNATURE = 255;

const isWithinMaxLength = (value: string) => value.length <= MAX_LENGTH_SIGNATURE;

/** A typed signature of any network: present and not longer than the device accepts. */
export const signatureSchema = withChecks(z.string(), {
    required: isFilled,
    tooLong: isWithinMaxLength,
});

/** A typed signature, narrowed to the network's signature type by its check. */
export const createSignatureSchema = <TSignature extends string>(
    isSignature: (value: string) => value is TSignature,
) =>
    withChecks(z.string(), {
        required: isFilled,
        tooLong: isWithinMaxLength,
        invalidSignature: isSignature,
    });
