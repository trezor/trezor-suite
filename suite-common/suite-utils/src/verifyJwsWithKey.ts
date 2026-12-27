import { secp256k1 } from '@noble/curves/secp256k1.js';

const UNCOMPRESSED_POINT_LENGTH = 65;

const decodeBase64 = (value: string) => new Uint8Array(Buffer.from(value, 'base64'));

const utf8ToBytes = (value: string) => new TextEncoder().encode(value);

/**
 * A PEM key is a base64 text wrapper around a small binary structure:
 * a header saying which algorithm and curve it is (23 bytes for our key),
 * followed by the public key itself. Noble wants only the raw key.
 */
const getPublicKeyPoint = (pem: string) =>
    decodeBase64(pem.replace(/-----[A-Z ]+-----/g, '')).slice(-UNCOMPRESSED_POINT_LENGTH);

/**
 * Use `@noble/curves` for signature verification instead of `jws`,
 * which needs a slow polyfill of Node's `crypto` (applies to web & desktop).
 */
export const verifyJwsWithKey = (jws: string, publicKey: string) => {
    const [header, payload, signature = ''] = jws.split('.');

    return secp256k1.verify(
        decodeBase64(signature),
        utf8ToBytes(`${header}.${payload}`),
        getPublicKeyPoint(publicKey),
        // OpenSSL signs the config and does not normalize S, so about half of the signatures have it high.
        { lowS: false },
    );
};
