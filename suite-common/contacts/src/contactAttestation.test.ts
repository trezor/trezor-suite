import { schnorr } from '@noble/curves/secp256k1.js';
import { hex, utf8 } from '@scure/base';

import {
    getContactAttestationDigest,
    isAttestableAddress,
    verifyContactAttestation,
} from './contactAttestation';
import { mockContactAddressShare } from '../mocks/mockContactAddressShare';

// Constants of the firmware's core/tests/test_apps.common.contacts.py.
const { address: ADDRESS, signature: SIGNATURE } = mockContactAddressShare();
const TESTNET_ADDRESS =
    'addr_test1qrv42wjda8r6mpfj40d36znlgfdcqp7jtj03ah8skh6u8wnrqua2vw243tmjfjt0h5wsru6appuz8c0pfd75ur7myyeqnsc9fs';
const OTHER_PUBKEY = '3bf0c63fcb93463407af97a5e5ee64fa883d107ef9e558472c4eb9aaaefa459d';
const SECRET = hex.decode('0000000000000000000000000000000000000000000000000000000000000003');

const signUnderTag = (tag: string) => {
    const slip44Bytes = new Uint8Array([0, 0, 0x07, 0x17]);
    const digest = schnorr.utils.taggedHash(tag, slip44Bytes, utf8.decode(ADDRESS));

    return hex.encode(schnorr.sign(digest, SECRET));
};

describe(getContactAttestationDigest.name, () => {
    it.each([
        [ADDRESS, '880a72e76227086097c18151e277c7b32e3d179797de75d1c54027a079b67771'],
        [TESTNET_ADDRESS, '19e45dc6468338eb294e0e10079c067d5cd7014b23abe1b5ccea96f035685e28'],
    ])('hashes %s as the firmware does', (address, digest) => {
        expect(hex.encode(getContactAttestationDigest({ slip44: 1815, address }))).toBe(digest);
    });
});

describe(isAttestableAddress.name, () => {
    it.each([ADDRESS, TESTNET_ADDRESS, '1BoatSLRHtKNngkdXEeobR76b53LETtpyT', 'a'.repeat(128)])(
        'accepts %s as the firmware does',
        address => {
            expect(isAttestableAddress(address)).toBe(true);
        },
    );

    it.each(['', 'a'.repeat(129), 'bitcoincash:qr95sy3j', `${ADDRESS} `, `${ADDRESS}\u00e9`])(
        'refuses %j as the firmware does',
        address => {
            expect(isAttestableAddress(address)).toBe(false);
        },
    );
});

describe(verifyContactAttestation.name, () => {
    it('accepts the attestation the firmware accepts', () => {
        expect(verifyContactAttestation(mockContactAddressShare())).toBe(true);
    });

    it('accepts upper-case hex', () => {
        const { pubkey } = mockContactAddressShare();
        const attestation = mockContactAddressShare({
            pubkey: pubkey.toUpperCase(),
            signature: SIGNATURE.toUpperCase(),
        });

        expect(verifyContactAttestation(attestation)).toBe(true);
    });

    it.each([
        ['another coin type', { slip44: 0 }],
        ['another address', { address: `${ADDRESS.slice(0, -1)}l` }],
        ['the address of another network', { address: TESTNET_ADDRESS }],
        ['another identity', { pubkey: OTHER_PUBKEY }],
        ['a flipped signature bit', { signature: SIGNATURE.replace('638e77', '638e76') }],
        ['a 31-byte pubkey', { pubkey: mockContactAddressShare().pubkey.slice(0, -2) }],
        ['a 63-byte signature', { signature: SIGNATURE.slice(0, -2) }],
        ['an empty address', { address: '' }],
    ])('refuses %s as the firmware does', (_, change) => {
        expect(verifyContactAttestation(mockContactAddressShare(change))).toBe(false);
    });

    it.each([
        ['a pubkey that is not on the curve', { pubkey: 'f'.repeat(64) }],
        ['a pubkey that is not hex', { pubkey: 'g'.repeat(64) }],
        ['a signature that is not hex', { signature: 'g'.repeat(128) }],
        // 1815 once cut to the 32 bits the digest has room for.
        ['a coin type over 32 bits', { slip44: 2 ** 32 + 1815 }],
        ['a negative coin type', { slip44: 1815 - 2 ** 32 }],
        ['a fractional coin type', { slip44: 1815.5 }],
        ['no coin type', { slip44: NaN }],
    ])('refuses %s', (_, change) => {
        expect(verifyContactAttestation(mockContactAddressShare(change))).toBe(false);
    });

    it('accepts only signatures under the tag of address attestations v1', () => {
        const isValidUnderTag = (tag: string) =>
            verifyContactAttestation(mockContactAddressShare({ signature: signUnderTag(tag) }));

        expect(isValidUnderTag('trezor/contact-address/v1')).toBe(true);
        expect(isValidUnderTag('trezor/contact-address/v2')).toBe(false);
        expect(isValidUnderTag('trezor/contact-messaging-key/v1')).toBe(false);
    });
});
