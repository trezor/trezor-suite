import { equalBytes } from '@noble/ciphers/utils.js';
import { schnorr } from '@noble/curves/secp256k1.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { concatBytes } from '@noble/hashes/utils.js';
import { hex, utf8 } from '@scure/base';

import { type Result, err, exhaustive, ok } from '@trezor/type-utils';
import { parseJSON } from '@trezor/utils';
import { z } from '@trezor/zod';

import { type ContactAddressShare, verifyContactAttestation } from './contactAttestation';
import { decodeContactId, encodeContactId, parseContactId } from './contactId';
import { type ContactsHotKey } from './contactsHotKey';
import { generateNostrSecretKey, isNostrPublicKey } from './nostr/keys';
import { decryptNip44, encryptNip44, getNip44ConversationKey } from './nostr/nip44';
import { type NostrEvent, finalizeNostrEvent } from './nostr/nostrEvent';

/**
 * Requests and replies share one regular kind (NIP-01, 1000-9999), which relays store: a contact
 * who is offline when a message is sent gets it later. Sharing the kind keeps the relay from
 * telling requests and replies apart.
 */
export const CONTACTS_MESSAGE_KIND = 7924;

// A request is signed over a BIP-340 tagged hash, never over a nostr event, so nothing else the
// hot key signs can pass for one.
const ADDRESS_REQUEST_TAG = 'trezor/contact-address-request/v1';

// Keyed with the hot key, so only the wallet that made a request can make or check its token.
const ADDRESS_REQUEST_TOKEN_TAG = 'trezor/contact-address-request-token/v1';

const PUBKEY_HEX = /^[0-9a-f]{64}$/;
const TOKEN_HEX = /^[0-9a-f]{64}$/;
const SIGNATURE_HEX = /^[0-9a-f]{128}$/;

/**
 * What a request carries and its answer returns. The requester recomputes the token from its hot
 * key, so it knows an answer is to a request of its own without keeping the requests it made.
 */
export type ContactAddressRequestTicket = {
    /** When the requester made the request, by their clock, in seconds. */
    requestedAt: number;
    /** HMAC-SHA256 under the requester's hot key, hex. */
    token: string;
};

/**
 * A contact asks for an address. The hot key their identity attested signs the request, so nobody
 * else can ask in their name.
 */
export type ContactAddressRequestMessage = {
    type: 'AddressRequest';
    /** The requester's contact ID. */
    contactId: string;
    slip44: number;
    /** BIP-340 signature by the requester's hot key, hex. */
    signature: string;
} & ContactAddressRequestTicket;

/**
 * A contact asks for an address, or sends one their Trezor attested. The address comes with the
 * ticket of the request it answers: the attestation says whose the address is, not whom it was
 * given to, so without the ticket anyone who got it could pass it on as an answer to someone else.
 */
export type ContactsMessage =
    | ContactAddressRequestMessage
    | { type: 'Address'; share: ContactAddressShare; ticket: ContactAddressRequestTicket };

export type ContactsMessageError = 'NotForThisKey' | 'InvalidMessage';

const MessageTypeSchema = z.object({ t: z.enum(['req', 'addr']) });

const TimestampSchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);

const AddressSchema = z.object({
    pubkey: z.string(),
    slip44: z.number(),
    address: z.string(),
    signature: z.string(),
    ts: TimestampSchema,
    token: z.string().regex(TOKEN_HEX),
});

const AddressRequestSchema = z.object({
    from: z.string(),
    slip44: z
        .number()
        .int()
        .min(0)
        .max(2 ** 32 - 1),
    ts: TimestampSchema,
    token: z.string().regex(TOKEN_HEX),
    sig: z.string().regex(SIGNATURE_HEX),
});

const getUint32Bytes = (value: number) => {
    const bytes = new Uint8Array(4);
    new DataView(bytes.buffer).setUint32(0, value, false);

    return bytes;
};

const getUint64Bytes = (value: number) => {
    const bytes = new Uint8Array(8);
    new DataView(bytes.buffer).setBigUint64(0, BigInt(value), false);

    return bytes;
};

type AddressRequestTokenParams = {
    /** The requester's own hot key. */
    hotKey: ContactsHotKey;
    /** The identity of the contact the request goes to, x-only hex. */
    contactPubkey: string;
    slip44: number;
    requestedAt: number;
};

const getAddressRequestToken = ({
    hotKey,
    contactPubkey,
    slip44,
    requestedAt,
}: AddressRequestTokenParams) =>
    PUBKEY_HEX.test(contactPubkey)
        ? hmac(
              sha256,
              hotKey.secretKey,
              concatBytes(
                  utf8.decode(ADDRESS_REQUEST_TOKEN_TAG),
                  hex.decode(contactPubkey),
                  getUint32Bytes(slip44),
                  getUint64Bytes(requestedAt),
              ),
          )
        : undefined;

type IsOwnAddressRequestTicketParams = Omit<AddressRequestTokenParams, 'requestedAt'> & {
    ticket: ContactAddressRequestTicket;
};

/** Whether the wallet made the ticket, for a request to that contact for that coin type. */
export const isOwnAddressRequestTicket = ({
    ticket,
    ...request
}: IsOwnAddressRequestTicketParams) => {
    const token = getAddressRequestToken({ ...request, requestedAt: ticket.requestedAt });

    return (
        token !== undefined &&
        TOKEN_HEX.test(ticket.token) &&
        equalBytes(token, hex.decode(ticket.token))
    );
};

type AddressRequestDigestParams = Pick<
    ContactAddressRequestMessage,
    'contactId' | 'slip44' | 'requestedAt' | 'token'
> & {
    /** The hot key the request is sealed to. */
    recipientHotPubkey: string;
};

// The recipient is signed too: whoever gets a request cannot pass it on to another wallet as the
// requester's own.
const getAddressRequestDigest = ({
    recipientHotPubkey,
    contactId,
    slip44,
    requestedAt,
    token,
}: AddressRequestDigestParams) => {
    const requesterPubkey = decodeContactId(contactId);

    if (
        !requesterPubkey.success ||
        !isNostrPublicKey(recipientHotPubkey) ||
        !TOKEN_HEX.test(token)
    ) {
        return undefined;
    }

    return schnorr.utils.taggedHash(
        ADDRESS_REQUEST_TAG,
        hex.decode(recipientHotPubkey),
        hex.decode(requesterPubkey.payload),
        getUint32Bytes(slip44),
        getUint64Bytes(requestedAt),
        hex.decode(token),
    );
};

type SignAddressRequestParams = Omit<AddressRequestDigestParams, 'token'> &
    Pick<AddressRequestTokenParams, 'hotKey' | 'contactPubkey'>;

export const signAddressRequest = ({
    hotKey,
    contactPubkey,
    ...request
}: SignAddressRequestParams): Result<ContactAddressRequestMessage, 'InvalidRecipient'> => {
    const { contactId, slip44, requestedAt } = request;
    const tokenBytes = getAddressRequestToken({ hotKey, contactPubkey, slip44, requestedAt });
    const token = tokenBytes ? hex.encode(tokenBytes) : undefined;
    const digest = token === undefined ? undefined : getAddressRequestDigest({ ...request, token });

    if (token === undefined || digest === undefined) {
        return err('InvalidRecipient');
    }

    return ok({
        type: 'AddressRequest',
        contactId,
        slip44,
        requestedAt,
        token,
        signature: hex.encode(schnorr.sign(digest, hotKey.secretKey)),
    });
};

type VerifyAddressRequestParams = {
    request: ContactAddressRequestMessage;
    /** The hot key the request arrived on. */
    recipientHotPubkey: string;
    /** The hot key the requester's identity attested, as the relays have it. */
    requesterHotPubkey: string;
};

/** Whether the requester's hot key signed the request for this recipient. */
export const verifyAddressRequest = ({
    request,
    recipientHotPubkey,
    requesterHotPubkey,
}: VerifyAddressRequestParams) => {
    const digest = getAddressRequestDigest({ ...request, recipientHotPubkey });

    if (!digest || !SIGNATURE_HEX.test(request.signature)) {
        return false;
    }

    try {
        return schnorr.verify(
            hex.decode(request.signature),
            digest,
            hex.decode(requesterHotPubkey),
        );
    } catch {
        // A hot key that is no point on the curve.
        return false;
    }
};

export const serializeContactsMessage = (message: ContactsMessage) => {
    switch (message.type) {
        case 'AddressRequest':
            return JSON.stringify({
                t: 'req',
                from: message.contactId,
                slip44: message.slip44,
                ts: message.requestedAt,
                token: message.token,
                sig: message.signature,
            });
        case 'Address': {
            const { slip44, address, pubkey, signature } = message.share;
            const { requestedAt, token } = message.ticket;

            return JSON.stringify({
                t: 'addr',
                slip44,
                address,
                pubkey,
                signature,
                ts: requestedAt,
                token,
            });
        }
        default:
            return exhaustive(message);
    }
};

// An address counts only with a valid attestation; the sender's contact ID is the signing key's.
const parseAddress = (json: unknown) => {
    const parsed = AddressSchema.safeParse(json);

    if (!parsed.success) {
        return undefined;
    }

    const attestation = {
        pubkey: parsed.data.pubkey.toLowerCase(),
        slip44: parsed.data.slip44,
        address: parsed.data.address,
        signature: parsed.data.signature.toLowerCase(),
    };
    const contactId = encodeContactId(attestation.pubkey);

    if (!contactId.success || !verifyContactAttestation(attestation)) {
        return undefined;
    }

    const share: ContactAddressShare = { ...attestation, contactId: contactId.payload };
    const ticket: ContactAddressRequestTicket = {
        requestedAt: parsed.data.ts,
        token: parsed.data.token,
    };

    return { share, ticket };
};

/**
 * The message, if it is a well-formed request or an address with a valid attestation. A request's
 * signature is not checked here: that takes the requester's hot key, which the relays have. Nor is
 * an address's ticket, which takes the wallet's own hot key.
 */
export const parseContactsMessage = (text: string): Result<ContactsMessage, 'InvalidMessage'> => {
    const json = parseJSON(text);
    const messageType = MessageTypeSchema.safeParse(json);

    if (!messageType.success) {
        return err('InvalidMessage');
    }

    if (messageType.data.t === 'addr') {
        const address = parseAddress(json);

        return address ? ok({ type: 'Address', ...address }) : err('InvalidMessage');
    }

    const request = AddressRequestSchema.safeParse(json);
    const contactId = request.success ? parseContactId(request.data.from) : undefined;

    if (!request.success || !contactId?.success) {
        return err('InvalidMessage');
    }

    return ok({
        type: 'AddressRequest',
        contactId: contactId.payload,
        slip44: request.data.slip44,
        requestedAt: request.data.ts,
        token: request.data.token,
        signature: request.data.sig,
    });
};

type SealContactsMessageParams = {
    message: ContactsMessage;
    recipientHotPubkey: string;
    createdAt: number;
};

/**
 * The message as an event only the recipient's hot key can open (NIP-44 v2). It is authored by a
 * key made for this one message, so the relay cannot link it to the sender; who sent an address
 * is proven by its attestation instead, and who sent a request by the signature of the requester's
 * hot key inside it.
 */
export const sealContactsMessage = ({
    message,
    recipientHotPubkey,
    createdAt,
}: SealContactsMessageParams): Result<NostrEvent, 'InvalidRecipient'> => {
    if (!isNostrPublicKey(recipientHotPubkey)) {
        return err('InvalidRecipient');
    }

    const senderSecretKey = generateNostrSecretKey();
    const conversationKey = getNip44ConversationKey({
        secretKey: senderSecretKey,
        publicKey: hex.decode(recipientHotPubkey),
    });
    const content = conversationKey.success
        ? encryptNip44({
              plaintext: serializeContactsMessage(message),
              conversationKey: conversationKey.payload,
          })
        : conversationKey;

    if (!content.success) {
        return err('InvalidRecipient');
    }

    return ok(
        finalizeNostrEvent({
            draft: {
                kind: CONTACTS_MESSAGE_KIND,
                created_at: createdAt,
                tags: [['p', recipientHotPubkey]],
                content: content.payload,
            },
            secretKey: senderSecretKey,
        }),
    );
};

type OpenContactsMessageParams = {
    /** Authentic (its id and signature checked), as the relay client delivers it. */
    event: NostrEvent;
    hotKey: ContactsHotKey;
};

export const openContactsMessage = ({
    event,
    hotKey,
}: OpenContactsMessageParams): Result<ContactsMessage, ContactsMessageError> => {
    const isForThisKey = event.tags.some(
        ([name, value]) => name === 'p' && value === hotKey.pubkey,
    );

    if (event.kind !== CONTACTS_MESSAGE_KIND || !isForThisKey) {
        return err('NotForThisKey');
    }

    const conversationKey = getNip44ConversationKey({
        secretKey: hotKey.secretKey,
        publicKey: hex.decode(event.pubkey),
    });
    const plaintext = conversationKey.success
        ? decryptNip44({ payload: event.content, conversationKey: conversationKey.payload })
        : conversationKey;

    return plaintext.success ? parseContactsMessage(plaintext.payload) : err('InvalidMessage');
};
