import { bech32, hex } from '@scure/base';

import { type Result, err, ok } from '@trezor/type-utils';

// The Trezor shows a wallet's contact identity as bech32 of its x-only public key with this prefix.
const CONTACT_ID_PREFIX = 'contact';
const PUBKEY_HEX = /^[0-9a-fA-F]{64}$/;
const PUBKEY_LENGTH = 32;

export type ContactIdError = 'InvalidContactId';

/** The canonical (lower-case) contact ID of a 64-hex x-only public key. */
export const encodeContactId = (pubkeyHex: string): Result<string, 'InvalidPubkey'> => {
    if (!PUBKEY_HEX.test(pubkeyHex)) {
        return err('InvalidPubkey');
    }

    return ok(bech32.encodeFromBytes(CONTACT_ID_PREFIX, hex.decode(pubkeyHex.toLowerCase())));
};

/**
 * The canonical contact ID of a typed or pasted one. The all-upper-case form QR codes use is
 * accepted; bech32 itself refuses mixed case.
 */
export const parseContactId = (input: string): Result<string, ContactIdError> => {
    const decoded = bech32.decodeUnsafe(input.trim());

    if (!decoded || decoded.prefix !== CONTACT_ID_PREFIX) {
        return err('InvalidContactId');
    }

    const pubkey = bech32.fromWordsUnsafe(decoded.words);

    if (!pubkey || pubkey.length !== PUBKEY_LENGTH) {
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
