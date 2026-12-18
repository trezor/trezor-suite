import { hex } from '@scure/base';

import { type Result, err, ok } from '@trezor/type-utils';

import { verifyMessagingKeyAttestation } from './contactAttestation';
import { getNostrPublicKey, isNostrPublicKey, isNostrSecretKey } from './nostr/keys';
import { type NostrEvent, finalizeNostrEvent } from './nostr/nostrEvent';

/**
 * The CipherKeyValue call a wallet's Trezor derives the wallet's contacts messaging key (its hot
 * key) with: without a screen, so Suite can read it whenever it needs to, and the same in every
 * Suite. Changing any field changes every wallet's hot key, so none of it may change. Suite refuses
 * host apps every CipherKeyValue call on this path (the CipherKeyValue popup flow), which names
 * the path again.
 */
export const CONTACTS_HOT_KEY_CIPHER_KEY_VALUE = {
    path: "m/10017'/0'",
    key: 'Trezor contacts messaging key',
    value: '00'.repeat(32),
    encrypt: true,
    askOnEncrypt: false,
    askOnDecrypt: false,
} as const;

/**
 * A replaceable kind (NIP-01, 10000-19999), authored by the hot key: a relay keeps only its newest
 * one.
 */
export const CONTACTS_HOT_KEY_ATTESTATION_KIND = 10777;

const SECRET_KEY_HEX = /^[0-9a-f]{64}$/;

/**
 * The key contacts encrypt messages to the wallet with. It lives only in Suite's memory; the
 * wallet's identity attests it once, on its Trezor, so contacts can find it by the wallet's
 * contact ID.
 */
export type ContactsHotKey = {
    secretKey: Uint8Array;
    /** x-only, hex. */
    pubkey: string;
};

/** The hot key in the value the Trezor ciphered, which is uniformly random 32 bytes. */
export const getContactsHotKey = (
    cipheredValue: string,
): Result<ContactsHotKey, 'InvalidHotKey'> => {
    const value = cipheredValue.toLowerCase();

    if (!SECRET_KEY_HEX.test(value)) {
        return err('InvalidHotKey');
    }

    const secretKey = hex.decode(value);

    if (!isNostrSecretKey(secretKey)) {
        return err('InvalidHotKey');
    }

    return ok({ secretKey, pubkey: getNostrPublicKey(secretKey) });
};

type CreateHotKeyAttestationEventParams = {
    hotKey: ContactsHotKey;
    /** The wallet's contact identity, x-only, hex. */
    identityPubkey: string;
    /** The identity's attestation of the hot key, as the Trezor signed it, hex. */
    signature: string;
    createdAt: number;
};

/**
 * The event that tells contacts the hot key speaks for the identity: the hot key authors it, names
 * the identity in a `p` tag, and carries the identity's attestation. The Trezor signs only the
 * attestation, never a nostr event.
 */
export const createHotKeyAttestationEvent = ({
    hotKey,
    identityPubkey,
    signature,
    createdAt,
}: CreateHotKeyAttestationEventParams) =>
    finalizeNostrEvent({
        draft: {
            kind: CONTACTS_HOT_KEY_ATTESTATION_KIND,
            created_at: createdAt,
            tags: [['p', identityPubkey]],
            content: signature,
        },
        secretKey: hotKey.secretKey,
    });

type GetAttestedHotKeyParams = {
    /** Authentic events, as a relay delivered them for the identity. */
    events: NostrEvent[];
    identityPubkey: string;
};

const isHotKeyAttestationFor = (event: NostrEvent, identityPubkey: string) =>
    event.kind === CONTACTS_HOT_KEY_ATTESTATION_KIND &&
    event.tags.some(([name, value]) => name === 'p' && value === identityPubkey) &&
    isNostrPublicKey(event.pubkey) &&
    verifyMessagingKeyAttestation({
        pubkey: identityPubkey,
        messagingPubkey: event.pubkey,
        signature: event.content,
    });

/**
 * The hot key the identity attested last. Anyone can publish an event that names the identity, so
 * only one with the identity's attestation of its author counts.
 */
export const getAttestedHotKey = ({ events, identityPubkey }: GetAttestedHotKeyParams) =>
    events
        .filter(event => isHotKeyAttestationFor(event, identityPubkey))
        .toSorted((a, b) => b.created_at - a.created_at)
        .at(0)?.pubkey;
