import { Entropy64, deriveSlip21Node, getOrThrow } from '@evolu/common';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

/**
 * The secret wardd stores the wallet under: the key of the SLIP-21 child `WARD` of the wallet's
 * Evolu node. Derived here, so wardd receives only this secret, never the node.
 */
export const deriveWardOwnerSecret = (evoluNode: string): string => {
    const node = getOrThrow(Entropy64.fromUnknown(hexToBytes(evoluNode)));

    return bytesToHex(deriveSlip21Node('WARD', node).slice(32));
};
