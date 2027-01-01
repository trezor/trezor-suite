import { hmac } from '@noble/hashes/hmac.js';
import { sha512 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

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
