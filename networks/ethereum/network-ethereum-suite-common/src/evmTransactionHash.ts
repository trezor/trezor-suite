import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

import { strip } from './ethUtils';

/** The txid a node gives a signed transaction: the keccak-256 hash of its serialized bytes. */
export const getEvmTransactionHash = (serializedTx: string): string =>
    `0x${bytesToHex(keccak_256(hexToBytes(strip(serializedTx).toLowerCase())))}`;
