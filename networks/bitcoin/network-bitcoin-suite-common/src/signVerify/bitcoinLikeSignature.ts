import type { Branded } from '@trezor/type-utils';

/**
 * A message signature in base64, 65 bytes on every network of the Bitcoin module and in both the
 * Trezor (BIP-137) and Electrum formats.
 */
export type BitcoinLikeSignature = string & Branded<'BitcoinLikeSignature'>;

// 65 bytes take 88 base64 characters, the last one a single padding character.
const SIGNATURE_PATTERN = /^[A-Za-z0-9+/]{87}=$/;

export const isBitcoinLikeSignature = (value: string): value is BitcoinLikeSignature =>
    SIGNATURE_PATTERN.test(value);
