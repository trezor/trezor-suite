import { type Result, err, ok } from '@trezor/type-utils';

import { decodeContactId } from './contactId';
import {
    CONTACTS_HOT_KEY_ATTESTATION_KIND,
    type ContactsHotKey,
    createHotKeyAttestationEvent,
    getAttestedHotKey,
} from './contactsHotKey';
import {
    CONTACTS_MESSAGE_KIND,
    type ContactAddressRequestMessage,
    type ContactAddressRequestTicket,
    type ContactsMessage,
    isOwnAddressRequestTicket,
    openContactsMessage,
    sealContactsMessage,
    signAddressRequest,
    verifyAddressRequest,
} from './contactsMessages';
import { type RelayPool } from './nostr/relayPool';

// How far back the inbox reaches. Relays keep messages, so a contact may answer while the wallet
// is offline; older ones are not shown again after every restart of the inbox.
export const CONTACTS_INBOX_WINDOW_SECONDS = 14 * 24 * 60 * 60;
const INBOX_LIMIT = 200;
// Hot key attestations are found by the identity they name, and anyone can name any identity: the
// limit leaves room for forged ones next to the real one. Enough forged events newer than it still
// hide it; the Trezor signs no nostr event, so the identity cannot author the event itself.
const HOT_KEY_ATTESTATION_LIMIT = 50;
// Whoever knows a contact's ID can send requests in its name. Each one is checked against the
// contact's hot key, which for this long is taken from the last lookup, not asked of the relays.
const REQUESTER_HOT_KEY_TTL_SECONDS = 60;

type RequesterHotKeyLookup = {
    hotPubkey: Promise<string | undefined>;
    fetchedAt: number;
};

type ContactsMessengerParams = {
    pool: RelayPool;
    /** The wallet's identity, x-only hex. */
    identityPubkey: string;
    hotKey: ContactsHotKey;
};

type SendParams = {
    recipientHotPubkey: string;
    message: ContactsMessage;
};

type RequestAddressParams = {
    /** The contact's identity, x-only hex. */
    contactPubkey: string;
    recipientHotPubkey: string;
    /** The wallet's own contact ID, which the contact answers. */
    contactId: string;
    slip44: number;
};

type IsOwnAddressRequestParams = {
    /** The identity that attested the address, x-only hex. */
    contactPubkey: string;
    slip44: number;
    ticket: ContactAddressRequestTicket;
};

const getNowSeconds = () => Math.floor(Date.now() / 1000);

/**
 * A wallet's contacts messages over nostr relays: its inbox on its hot key, the attestation of
 * that key, and sealed messages to contacts' hot keys. It holds the hot key, so it lives only
 * while the wallet's inbox is open.
 */
export class ContactsMessenger {
    readonly hotPubkey: string;

    private readonly pool: RelayPool;
    private readonly identityPubkey: string;
    private readonly hotKey: ContactsHotKey;
    // By the requester's identity. Only contacts' requests are checked, so it stays as small as
    // the list of contacts.
    private readonly requesterHotKeys = new Map<string, RequesterHotKeyLookup>();

    constructor({ pool, identityPubkey, hotKey }: ContactsMessengerParams) {
        this.pool = pool;
        this.identityPubkey = identityPubkey;
        this.hotKey = hotKey;
        this.hotPubkey = hotKey.pubkey;
    }

    subscribeInbox(onMessage: (message: ContactsMessage) => void) {
        return this.pool.subscribe({
            filters: [
                {
                    kinds: [CONTACTS_MESSAGE_KIND],
                    '#p': [this.hotKey.pubkey],
                    since: getNowSeconds() - CONTACTS_INBOX_WINDOW_SECONDS,
                    limit: INBOX_LIMIT,
                },
            ],
            onEvent: event => {
                // Anyone can write to the hot key; what does not open is dropped.
                const message = openContactsMessage({ event, hotKey: this.hotKey });

                if (message.success) {
                    onMessage(message.payload);
                }
            },
        });
    }

    /** The hot key the identity attested last, as the relays have it. */
    async fetchHotKey(identityPubkey: string) {
        const { hotPubkey } = await this.queryHotKey(identityPubkey);

        return hotPubkey;
    }

    /**
     * Whether contacts find this hot key for the wallet's identity. Unknown until a relay sent all
     * it stores, so relays that cannot be reached do not read as a key nobody published.
     */
    async isHotKeyAttested(): Promise<boolean | undefined> {
        const { hotPubkey, isComplete } = await this.queryHotKey(this.identityPubkey);

        if (hotPubkey === this.hotKey.pubkey) {
            return true;
        }

        return isComplete ? false : undefined;
    }

    /** Publishes the identity's attestation of the hot key, as the Trezor signed it. */
    async publishHotKeyAttestation(
        signature: string,
    ): Promise<Result<void, 'InvalidAttestation' | 'NotDelivered'>> {
        const attestation = createHotKeyAttestationEvent({
            hotKey: this.hotKey,
            identityPubkey: this.identityPubkey,
            signature,
            createdAt: getNowSeconds(),
        });
        const hotPubkey = getAttestedHotKey({
            events: [attestation],
            identityPubkey: this.identityPubkey,
        });

        if (hotPubkey !== this.hotKey.pubkey) {
            return err('InvalidAttestation');
        }

        return (await this.pool.publish(attestation)) ? ok() : err('NotDelivered');
    }

    async send({
        recipientHotPubkey,
        message,
    }: SendParams): Promise<Result<void, 'InvalidRecipient' | 'NotDelivered'>> {
        const event = sealContactsMessage({
            message,
            recipientHotPubkey,
            createdAt: getNowSeconds(),
        });

        if (!event.success) {
            return event;
        }

        return (await this.pool.publish(event.payload)) ? ok() : err('NotDelivered');
    }

    /** Asks a contact for an address, with a request signed by the wallet's hot key. */
    async requestAddress({
        contactPubkey,
        recipientHotPubkey,
        contactId,
        slip44,
    }: RequestAddressParams): Promise<Result<void, 'InvalidRecipient' | 'NotDelivered'>> {
        const request = signAddressRequest({
            hotKey: this.hotKey,
            contactPubkey,
            recipientHotPubkey,
            contactId,
            slip44,
            requestedAt: getNowSeconds(),
        });

        if (!request.success) {
            return request;
        }

        const sent = await this.send({ recipientHotPubkey, message: request.payload });

        return sent;
    }

    /**
     * Whether the hot key the requester's identity attested signed the request for this wallet.
     * Anyone can write to the hot key and name any contact ID, so a request counts only with this.
     */
    async isAddressRequestAuthentic(request: ContactAddressRequestMessage) {
        const requesterPubkey = decodeContactId(request.contactId);
        const requesterHotPubkey = requesterPubkey.success
            ? await this.fetchRequesterHotKey(requesterPubkey.payload)
            : undefined;

        return (
            requesterHotPubkey !== undefined &&
            verifyAddressRequest({
                request,
                recipientHotPubkey: this.hotKey.pubkey,
                requesterHotPubkey,
            })
        );
    }

    /**
     * Whether an address answers a request this wallet made to the contact for the coin type,
     * within the inbox's window. Anything else was not asked for, whoever attested it.
     */
    isOwnAddressRequest({ contactPubkey, slip44, ticket }: IsOwnAddressRequestParams) {
        return (
            ticket.requestedAt >= getNowSeconds() - CONTACTS_INBOX_WINDOW_SECONDS &&
            isOwnAddressRequestTicket({ hotKey: this.hotKey, contactPubkey, slip44, ticket })
        );
    }

    close() {
        this.pool.close();
        this.hotKey.secretKey.fill(0);
    }

    private fetchRequesterHotKey(identityPubkey: string) {
        const now = getNowSeconds();
        const lookup = this.requesterHotKeys.get(identityPubkey);

        if (lookup && now - lookup.fetchedAt < REQUESTER_HOT_KEY_TTL_SECONDS) {
            return lookup.hotPubkey;
        }

        const hotPubkey = this.fetchHotKey(identityPubkey);
        this.requesterHotKeys.set(identityPubkey, { hotPubkey, fetchedAt: now });

        return hotPubkey;
    }

    private async queryHotKey(identityPubkey: string) {
        const { events, isComplete } = await this.pool.query({
            filters: [
                {
                    kinds: [CONTACTS_HOT_KEY_ATTESTATION_KIND],
                    '#p': [identityPubkey],
                    limit: HOT_KEY_ATTESTATION_LIMIT,
                },
            ],
        });

        return { hotPubkey: getAttestedHotKey({ events, identityPubkey }), isComplete };
    }
}
