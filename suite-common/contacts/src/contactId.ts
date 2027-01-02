import { secp256k1 } from '@noble/curves/secp256k1.js';
import { bech32, hex } from '@scure/base';

import { type Result, err, ok } from '@trezor/type-utils';

// The Trezor shows a wallet's contact identity as bech32 of its x-only public key with this prefix.
const CONTACT_ID_PREFIX = 'contact';
const PUBKEY_HEX = /^[0-9a-fA-F]{64}$/;
const PUBKEY_LENGTH = 32;
const EVEN_Y_PREFIX = 0x02;

export type ContactIdError = 'InvalidContactId';

const isPubkeyOnCurve = (pubkey: Uint8Array) =>
    secp256k1.utils.isValidPublicKey(Uint8Array.of(EVEN_Y_PREFIX, ...pubkey));

/** The canonical (lower-case) contact ID of a 64-hex x-only public key. */
export const encodeContactId = (pubkeyHex: string): Result<string, 'InvalidPubkey'> => {
    if (!PUBKEY_HEX.test(pubkeyHex)) {
        return err('InvalidPubkey');
    }

    return ok(bech32.encodeFromBytes(CONTACT_ID_PREFIX, hex.decode(pubkeyHex.toLowerCase())));
};

/**
 * The canonical contact ID of a typed or pasted one. The all-upper-case form QR codes use is
 * accepted; bech32 itself refuses mixed case. A key that is not on the curve is refused, as the
 * Trezor refuses to authorize such a contact.
 */
export const parseContactId = (input: string): Result<string, ContactIdError> => {
    const decoded = bech32.decodeUnsafe(input.trim());

    if (!decoded || decoded.prefix !== CONTACT_ID_PREFIX) {
        return err('InvalidContactId');
    }

    const pubkey = bech32.fromWordsUnsafe(decoded.words);

    if (!pubkey || pubkey.length !== PUBKEY_LENGTH || !isPubkeyOnCurve(pubkey)) {
        return err('InvalidContactId');
    }

    return ok(bech32.encodeFromBytes(CONTACT_ID_PREFIX, pubkey));
};

/** The 64-hex x-only public key of a canonical contact ID. */
export const decodeContactId = (contactId: string): Result<string, ContactIdError> => {
    const canonicalContactId = parseContactId(contactId);

    if (!canonicalContactId.success || canonicalContactId.payload !== contactId) {
        return err('InvalidContactId');
    }

    return ok(hex.encode(bech32.decodeToBytes(contactId).bytes));
};
