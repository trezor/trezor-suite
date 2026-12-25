import { bech32, bech32m, hex } from '@scure/base';

import { err, ok } from '@trezor/type-utils';

import { decodeContactId, encodeContactId, parseContactId } from './contactId';

// The pair of the firmware's test_encode_contact_id (core/tests/test_apps.common.contacts.py).
const PUBKEY = '3bf0c63fcb93463407af97a5e5ee64fa883d107ef9e558472c4eb9aaaefa459d';
const CONTACT_ID = 'contact180cvv07tjdrrgpa0j7j7tmnyl2yr6yr7l8j4s3evf6u64th6gkwsh4yruf';

const malformedContactIds = [
    ['empty', ''],
    ['a wrong checksum', `${CONTACT_ID.slice(0, -1)}q`],
    ['a changed character', CONTACT_ID.replace('180c', '180q')],
    ['a missing character', CONTACT_ID.slice(0, -1)],
    ['mixed case', CONTACT_ID.replace('contact', 'Contact')],
    ['a space inside', CONTACT_ID.replace('180c', '180c ')],
    ['another prefix', bech32.encodeFromBytes('npub', hex.decode(PUBKEY))],
    ['bech32m instead of bech32', bech32m.encodeFromBytes('contact', hex.decode(PUBKEY))],
    ['a 31-byte key', bech32.encodeFromBytes('contact', hex.decode(PUBKEY.slice(2)))],
    ['a 33-byte key', bech32.encodeFromBytes('contact', hex.decode(`02${PUBKEY}`))],
];

describe(encodeContactId.name, () => {
    it('encodes a pubkey as the firmware does', () => {
        expect(encodeContactId(PUBKEY)).toEqual(ok(CONTACT_ID));
        expect(encodeContactId(PUBKEY.toUpperCase())).toEqual(ok(CONTACT_ID));
    });

    it.each([
        ['empty', ''],
        ['31 bytes', PUBKEY.slice(2)],
        ['33 bytes', `02${PUBKEY}`],
        ['not hex', `${PUBKEY.slice(0, -1)}g`],
    ])('refuses a pubkey that is %s', (_, pubkey) => {
        expect(encodeContactId(pubkey)).toEqual(err('InvalidPubkey'));
    });
});

describe(parseContactId.name, () => {
    it.each([
        ['a canonical contact ID', CONTACT_ID],
        ['the upper-case form of QR codes', CONTACT_ID.toUpperCase()],
        ['surrounding whitespace', ` ${CONTACT_ID}\n`],
    ])('accepts %s', (_, input) => {
        expect(parseContactId(input)).toEqual(ok(CONTACT_ID));
    });

    it.each(malformedContactIds)('refuses %s', (_, input) => {
        expect(parseContactId(input)).toEqual(err('InvalidContactId'));
    });
});

describe(decodeContactId.name, () => {
    it('returns the pubkey of a contact ID', () => {
        expect(decodeContactId(CONTACT_ID)).toEqual(ok(PUBKEY));
    });

    it.each([
        ...malformedContactIds,
        ['the upper-case form', CONTACT_ID.toUpperCase()],
        ['surrounding whitespace', `${CONTACT_ID} `],
    ])('refuses %s', (_, contactId) => {
        expect(decodeContactId(contactId)).toEqual(err('InvalidContactId'));
    });
});
