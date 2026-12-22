import { secp256k1 } from '@noble/curves/secp256k1.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex } from '@noble/hashes/utils.js';

import { HD_HARDENED_PATH_PART } from '@trezor/crypto-utils';
import { bip32 } from '@trezor/utxo-lib';

import { validatePath } from './pathUtils';
import { ENTROPY_CHECK_ETHEREUM_XPUB_PATH } from '../data/config';

export const ETHEREUM_XPUB_ADDRESS_N = validatePath(ENTROPY_CHECK_ETHEREUM_XPUB_PATH);

const ADDRESS_BYTE_LENGTH = 20;

// EIP-55: https://eips.ethereum.org/EIPS/eip-55
const toChecksumAddress = (lowercaseAddressHex: string) => {
    const hashHex = bytesToHex(keccak_256(new TextEncoder().encode(lowercaseAddressHex)));
    const checksummed = [...lowercaseAddressHex]
        .map((char, i) => (parseInt(hashHex.charAt(i), 16) >= 8 ? char.toUpperCase() : char))
        .join('');

    return `0x${checksummed}`;
};

/**
 * Derives an EIP-55 checksummed Ethereum address from an xpub, e.g. the one at `m/44'/60'/0'`,
 * the same as the device returns for `m/44'/60'/...` paths.
 * The version bytes of the xpub don't matter, only its key and chain code.
 * @param xpub extended public key of the node, e.g. the legacy-format xpub at m/44'/60'/0'
 * @param relativePath non-hardened indexes relative to the xpub node, e.g. `[0, 3]` for `<xpub path>/0/3`
 */
export const deriveEthereumAddressFromXpub = (xpub: string, relativePath: number[]) => {
    const node = relativePath.reduce((parentNode, index) => {
        if (index >= HD_HARDENED_PATH_PART) {
            throw new Error('Hardened index cannot be derived from xpub');
        }

        return parentNode.derive(index);
    }, bip32.fromBase58(xpub));

    const uncompressedPublicKey = secp256k1.Point.fromBytes(node.publicKey).toBytes(false);
    // The address is the end of the hash of the public key without its 0x04 prefix.
    const publicKeyHash = keccak_256(uncompressedPublicKey.subarray(1));

    return toChecksumAddress(bytesToHex(publicKeyHash.subarray(-ADDRESS_BYTE_LENGTH)));
};

/** Path relative to `m/44'/60'/0'`, or undefined if the path is not its non-hardened descendant. */
export const getEthereumRelativePath = (addressN: number[]) => {
    const isUnderEthereumXPub = ETHEREUM_XPUB_ADDRESS_N.every((part, i) => addressN[i] === part);
    const relativePath = addressN.slice(ETHEREUM_XPUB_ADDRESS_N.length);
    const isNonHardened = relativePath.every(part => part < HD_HARDENED_PATH_PART);

    return isUnderEthereumXPub && isNonHardened ? relativePath : undefined;
};
