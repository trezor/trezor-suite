import { secp256k1 } from '@noble/curves/secp256k1.js';

import { getJWSPublicKey } from '@trezor/env-utils';

const UNCOMPRESSED_POINT_LENGTH = 65;

// The DER of an EC public key ends with its point.
const getPublicKeyPoint = () => {
    const der = Buffer.from(getJWSPublicKey().replace(/-----[^-]+-----|\s/g, ''), 'base64');

    return der.subarray(-UNCOMPRESSED_POINT_LENGTH);
};

/**
 * Verifies the signature of a message system config in the Electron main process. The message
 * system keys are secp256k1, which the BoringSSL behind Electron's `crypto` does not support, so
 * `verifyJws` throws there for every config.
 */
export const verifyMessageSystemJws = (jws: string) => {
    const [header, payload, signature = ''] = jws.split('.');

    return secp256k1.verify(
        Buffer.from(signature, 'base64url'),
        Buffer.from(`${header}.${payload}`),
        getPublicKeyPoint(),
        // The configs are signed by OpenSSL, which does not normalize signatures to a low `s`.
        { lowS: false },
    );
};
