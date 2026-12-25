import { type Result, err, ok } from '@trezor/type-utils';

import { type ContactAddressShare, verifyContactAttestation } from './contactAttestation';
import { decodeContactId, parseContactId } from './contactId';

const CONTACT_CARD_SCHEME = 'trezor-contact:';
const SLIP44 = /^\d{1,10}$/;
// As in BIP-21, a card with an unknown parameter of this prefix must not be used; other unknown
// parameters are ignored. No required parameter is known yet.
const REQUIRED_PARAM_PREFIX = 'req-';

/**
 * What a user hands a payer, as text or a QR code: their contact ID and, on a payment card, an
 * address their Trezor attested.
 */
export type ContactCard = {
    contactId: string;
    share?: ContactAddressShare;
};

/** `trezor-contact:<contact ID>?coin=<SLIP-44>&address=<address>&signature=<hex>` */
export const encodeContactCard = ({ contactId, slip44, address, signature }: ContactAddressShare) =>
    `${CONTACT_CARD_SCHEME}${contactId}?${new URLSearchParams({
        coin: String(slip44),
        address,
        signature,
    }).toString()}`;

const parseCardParams = (query: string) => {
    try {
        return new URLSearchParams(query);
    } catch {
        // React Native's URLSearchParams throws on a broken percent escape.
        return undefined;
    }
};

const hasRequiredParam = (params: URLSearchParams) =>
    [...params.keys()].some(name => name.startsWith(REQUIRED_PARAM_PREFIX));

/**
 * A typed, pasted or scanned contact ID or payment card. A card counts only with a valid
 * attestation by the contact ID it names: whoever passes it on cannot swap the address.
 */
export const parseContactCard = (input: string): Result<ContactCard, 'InvalidContactCard'> => {
    const value = input.trim();

    if (!value.toLowerCase().startsWith(CONTACT_CARD_SCHEME)) {
        const contactId = parseContactId(value);

        return contactId.success ? ok({ contactId: contactId.payload }) : err('InvalidContactCard');
    }

    const [contactIdPart = '', ...queryParts] = value.slice(CONTACT_CARD_SCHEME.length).split('?');
    const contactId = parseContactId(contactIdPart);
    const params = parseCardParams(queryParts.join('?'));

    if (!contactId.success || !params || hasRequiredParam(params)) {
        return err('InvalidContactCard');
    }

    const coin = params.get('coin') ?? '';
    const address = params.get('address') ?? '';
    const signature = (params.get('signature') ?? '').toLowerCase();

    if (!SLIP44.test(coin)) {
        return err('InvalidContactCard');
    }

    const pubkey = decodeContactId(contactId.payload);

    if (!pubkey.success) {
        return err('InvalidContactCard');
    }

    const attestation = { pubkey: pubkey.payload, slip44: Number(coin), address, signature };

    if (!verifyContactAttestation(attestation)) {
        return err('InvalidContactCard');
    }

    return ok({
        contactId: contactId.payload,
        share: { ...attestation, contactId: contactId.payload },
    });
};
