import { hmac } from '@noble/hashes/hmac.js';
import { sha512 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

const wardChildLabel = new TextEncoder().encode('\x00WARD');

/** Derive the WARD child locally so the daemon receives only the WARD owner secret. */
export const deriveWardOwnerSecret = (evoluNode: string): string => {
    const node = hexToBytes(evoluNode);
    if (node.length !== 64) throw new Error('evoluNode must be a 64-byte SLIP-21 node');
    const wardChild = hmac(sha512, node.subarray(0, 32), wardChildLabel);

    return bytesToHex(wardChild.subarray(32));
};

const slip21Node = (parent: Uint8Array, label: string) =>
    hmac(sha512, parent.subarray(0, 32), new TextEncoder().encode(`\x00${label}`));

/**
 * The Evolu owner id wardd stores the wallet under, from its WARD owner secret: the first 16 bytes
 * of the SLIP-21 node `OwnerIdBytes` of the secret, base64url (as Evolu derives it). The caller
 * that holds the delegated key funds only this owner, not whatever owner wardd reports.
 */
export const deriveWardOwnerId = (wardOwnerSecret: string): string => {
    const seed = hexToBytes(wardOwnerSecret);
    const master = hmac(sha512, new TextEncoder().encode('Symmetric key seed'), seed);

    return btoa(String.fromCharCode(...slip21Node(master, 'OwnerIdBytes').subarray(32, 48)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
};
