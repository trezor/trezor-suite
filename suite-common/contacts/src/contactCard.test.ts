import { schnorr } from '@noble/curves/secp256k1.js';
import { hex } from '@scure/base';

import { err, ok } from '@trezor/type-utils';

import { getContactAttestationDigest } from './contactAttestation';
import { encodeContactCard, parseContactCard } from './contactCard';
import { mockContactAddressShare } from '../mocks/mockContactAddressShare';

const SHARE = mockContactAddressShare();
const { contactId: CONTACT_ID, address: ADDRESS, signature: SIGNATURE } = SHARE;
const CARD = `trezor-contact:${CONTACT_ID}?coin=1815&address=${ADDRESS}&signature=${SIGNATURE}`;
const OTHER_CONTACT_ID = 'contact180cvv07tjdrrgpa0j7j7tmnyl2yr6yr7l8j4s3evf6u64th6gkwsh4yruf';

describe(encodeContactCard.name, () => {
    it('writes the contact ID, the coin type, the address and the signature', () => {
        expect(encodeContactCard(SHARE)).toBe(CARD);
    });
});

describe(parseContactCard.name, () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each([
        ['a payment card', CARD],
        ['surrounding whitespace', `\n ${CARD} `],
        ['an upper-case scheme', CARD.replace('trezor-contact:', 'TREZOR-CONTACT:')],
        ['an upper-case contact ID', CARD.replace(CONTACT_ID, CONTACT_ID.toUpperCase())],
        ['an upper-case signature', CARD.replace(SIGNATURE, SIGNATURE.toUpperCase())],
        ['an unknown parameter', `${CARD}&note=hello`],
        ['an unknown parameter with "req-" further on', `${CARD}&note=req-x&prereq-x=1`],
    ])('accepts %s', (_, input) => {
        expect(parseContactCard(input)).toEqual(ok({ contactId: CONTACT_ID, share: SHARE }));
    });

    it.each([CONTACT_ID, CONTACT_ID.toUpperCase(), ` ${CONTACT_ID}\n`])(
        'reads the bare contact ID %j as a card without an address',
        input => {
            expect(parseContactCard(input)).toEqual(ok({ contactId: CONTACT_ID }));
        },
    );

    it.each([
        ['empty', ''],
        ['another text', 'hello'],
        ['a damaged bare contact ID', CONTACT_ID.replace('1lyc', '1lyq')],
        ['a damaged contact ID', CARD.replace('1lyc', '1lyq')],
        ['a damaged address', CARD.replace('addr1q8', 'addr1q9')],
        ['a damaged signature', CARD.replace('signature=efe6', 'signature=efe7')],
        ['a cut signature', CARD.slice(0, -1)],
        ['another scheme', CARD.replace('trezor-contact:', 'trezor-contact2:')],
        ['no scheme', CARD.replace('trezor-contact:', '')],
        ['no parameters', `trezor-contact:${CONTACT_ID}`],
        ['no contact ID', CARD.replace(CONTACT_ID, '')],
        ['no coin type', CARD.replace('coin=1815&', '')],
        ['no address', CARD.replace(`&address=${ADDRESS}`, '')],
        ['no signature', CARD.replace(`&signature=${SIGNATURE}`, '')],
        ['another coin type', CARD.replace('coin=1815', 'coin=0')],
        ['a coin type that is not a number', CARD.replace('coin=1815', 'coin=0x717')],
        ['a coin type over 32 bits', CARD.replace('coin=1815', `coin=${2 ** 32 + 1815}`)],
        [
            'a swapped address before the attested one',
            CARD.replace('&address', '&address=x&address'),
        ],
        ['an unknown required parameter', `${CARD}&req-expires=1`],
        ['an unknown required parameter without a value', `${CARD}&req-expires`],
        ['a required parameter first', CARD.replace('?coin', '?req-expires=1&coin')],
        ['a required parameter after a question mark', `${CARD}&note=why?&req-expires=1`],
        ['the contact ID of someone else', CARD.replace(CONTACT_ID, OTHER_CONTACT_ID)],
    ])('refuses a card with %s', (_, input) => {
        expect(parseContactCard(input)).toEqual(err('InvalidContactCard'));
    });

    it('refuses an address that someone else attested', () => {
        const secret = hex.decode('2'.repeat(64));
        const address = '1BoatSLRHtKNngkdXEeobR76b53LETtpyT';
        const digest = getContactAttestationDigest({ slip44: 0, address });
        const signature = hex.encode(schnorr.sign(digest, secret));
        const card = encodeContactCard({ ...SHARE, slip44: 0, address, signature });

        expect(parseContactCard(card)).toEqual(err('InvalidContactCard'));
    });

    it('refuses a broken percent escape', () => {
        const card = CARD.replace('coin=1815', 'coin=%');

        expect(parseContactCard(card)).toEqual(err('InvalidContactCard'));

        // React Native's URLSearchParams throws on it.
        jest.spyOn(globalThis, 'URLSearchParams').mockImplementation(() => {
            throw new URIError('URI malformed');
        });

        expect(parseContactCard(card)).toEqual(err('InvalidContactCard'));
    });
});
