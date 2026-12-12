import {
    Entropy64,
    OwnerIdBytes,
    OwnerSecret,
    createSlip21,
    deriveSlip21Node,
    getOrThrow,
    ownerIdBytesToOwnerId,
} from '@evolu/common';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

/**
 * The secret wardd stores the wallet under: the key of the SLIP-21 child `WARD` of the wallet's
 * Evolu node. Derived here, so wardd receives only this secret, never the node.
 */
export const deriveWardOwnerSecret = (evoluNode: string): string => {
    const node = getOrThrow(Entropy64.fromUnknown(hexToBytes(evoluNode)));

    return bytesToHex(deriveSlip21Node('WARD', node).slice(32));
};

/**
 * The Evolu owner id of a WARD owner secret, derived as Suite derives its own owner from the node
 * the device returns (`createEvoluAppOwnerFromTrezorData`). The caller that holds the delegated
 * key funds only this owner, not whatever owner wardd reports.
 */
export const deriveWardOwnerId = (wardOwnerSecret: string): string => {
    const secret = getOrThrow(OwnerSecret.fromUnknown(hexToBytes(wardOwnerSecret)));

    return ownerIdBytesToOwnerId(
        getOrThrow(OwnerIdBytes.fromUnknown(createSlip21(secret, ['OwnerIdBytes']).slice(0, 16))),
    );
};
