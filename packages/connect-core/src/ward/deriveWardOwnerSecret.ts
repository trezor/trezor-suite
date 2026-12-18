import { hmac } from '@noble/hashes/hmac.js';
import { sha512 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import { base64urlnopad } from '@scure/base';

const SLIP21_NODE_BYTES = 64;

/**
 * The secret wardd stores the wallet under: the key of the SLIP-21 child `WARD` of the wallet's
 * Evolu node. Derived here, so wardd receives only this secret, never the node.
 */
export const deriveWardOwnerSecret = (evoluNode: string): string => {
    const node = hexToBytes(evoluNode);
    if (node.length !== SLIP21_NODE_BYTES) {
        throw new Error(`the Evolu node must be ${SLIP21_NODE_BYTES} bytes`);
    }

    // A SLIP-21 node is the chain code followed by the key. The chain code derives the child, whose
    // label is prefixed with a zero byte.
    const wardNode = hmac(sha512, node.subarray(0, 32), utf8ToBytes('\0WARD'));

    return bytesToHex(wardNode.subarray(32));
};

/**
 * The Evolu owner id of a WARD owner secret, derived as Suite derives its own owner from the node
 * the device returns (`createEvoluAppOwnerFromTrezorData`): the first 16 bytes of the SLIP-21 key
 * `OwnerIdBytes`, base64url. wardd derives it with Evolu's own functions; its tests compare the two.
 * The caller that holds the delegated key funds only this owner, not whatever owner wardd reports.
 */
export const deriveWardOwnerId = (wardOwnerSecret: string): string => {
    const master = hmac(sha512, utf8ToBytes('Symmetric key seed'), hexToBytes(wardOwnerSecret));
    const ownerIdNode = hmac(sha512, master.subarray(0, 32), utf8ToBytes('\0OwnerIdBytes'));

    return base64urlnopad.encode(ownerIdNode.subarray(32, 48));
};
