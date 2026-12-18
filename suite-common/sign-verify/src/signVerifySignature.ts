import { String, createType, err, maxLength, minLength, ok } from '@evolu/common';

export const MAX_LENGTH_SIGNATURE = 255;

/** A typed signature of any network: present and not longer than the device accepts. */
export const Signature = maxLength(MAX_LENGTH_SIGNATURE)(minLength(1)(String));

/** A typed signature, narrowed to the network's signature type by its check. */
export const createSignature = <TSignature extends string>(
    isSignature: (value: string) => value is TSignature,
) =>
    createType(
        'NetworkSignature',
        Signature,
        value =>
            isSignature(value) ? ok(value) : err({ type: 'NetworkSignature' as const, value }),
        () => 'The signature is not valid.',
    );
