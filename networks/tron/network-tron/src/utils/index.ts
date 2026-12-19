export { type TronBandwidthFeeLevel, computeBandwidthFeeLevel } from './bandwidthFee';

import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';

const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

// Tron base58check address → 21-byte raw address (includes 0x41 network prefix).
export const tronAddressToBytes = (address: string): Uint8Array | null => {
    if (address.length !== 34 || !address.startsWith('T')) return null;
    let num = 0n;
    for (const char of address) {
        const idx = BASE58.indexOf(char);
        if (idx < 0) return null;
        num = num * 58n + BigInt(idx);
    }
    const full = hexToBytes(num.toString(16).padStart(50, '0'));
    const payload = full.slice(0, 21);
    const checksum = full.slice(21);
    const expected = sha256(sha256(payload)).slice(0, 4);
    if (!checksum.every((b, i) => b === expected[i])) return null;

    return payload;
};

export const tronTxIdFromRawData = (rawDataHex: string): string =>
    bytesToHex(sha256(hexToBytes(rawDataHex)));

export const tronAddressToHex = (address: string): string | null => {
    const bytes = tronAddressToBytes(address);

    return bytes ? bytesToHex(bytes) : null;
};

// Inverse of tronAddressToBytes: 21-byte raw address → base58check Tron address.
export const tronBytesToAddress = (bytes: Uint8Array): string | null => {
    if (bytes.length !== 21) return null;
    const checksum = sha256(sha256(bytes)).slice(0, 4);
    const full = new Uint8Array(25);
    full.set(bytes);
    full.set(checksum, 21);
    let num = BigInt(`0x${bytesToHex(full)}`);
    let result = '';
    while (num > 0n) {
        result = BASE58[Number(num % 58n)] + result;
        num /= 58n;
    }

    return result;
};

// Inverse of tronAddressToHex: the 21 raw bytes in hex → base58check Tron address.
export const tronHexToAddress = (hex: string): string | null =>
    /^[0-9a-fA-F]{42}$/.test(hex) ? tronBytesToAddress(hexToBytes(hex)) : null;
