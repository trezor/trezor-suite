import { type DeviceRootState } from '@suite-common/device';
import {
    type SuiteSyncDataRootState,
    selectSuiteSyncContactAddresses,
} from '@suite-common/suite-sync';
import TrezorConnect, { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { type Result, err, exhaustive, ok } from '@trezor/type-utils';

import { addContactAddressThunk } from './contactAddressThunks';
import { type ContactAddressShare } from './contactAttestation';
import { decodeContactId } from './contactId';
import { CONTACTS_SLIP44S } from './contactPayments';
import { type ContactsError, getContactsErrorFromConnect } from './contactsErrors';
import { CONTACTS_HOT_KEY_CIPHER_KEY_VALUE, getContactsHotKey } from './contactsHotKey';
import { type ContactsMessage } from './contactsMessages';
import { CONTACTS_INBOX_WINDOW_SECONDS } from './contactsMessenger';
import {
    type ContactsRootState,
    contactsActions,
    selectContactAddressRequests,
    selectContactsIdentityContactId,
    selectContactsMessaging,
} from './contactsSlice';
import {
    CONTACTS_ACTION_PREFIX,
    type ContactsStorageDeps,
    findContact,
    getConnectDevice,
    getContactsDevice,
    getNowSeconds,
} from './contactsThunkHelpers';
import { type EnsureContactIdentityThunkState, ensureContactIdentityThunk } from './contactsThunks';
import { type ContactsMessagingDep, type WalletContactsMessenger } from './createContactsMessaging';

export type ContactsMessagingServiceDeps = WithServices<ContactsMessagingDep>;

// How many addresses nobody paid yet the wallet keeps of one contact for one coin type. A contact
// answers a request with the address it gave last until that is used, so more of them serve
// nothing, and every one is a row Suite Sync keeps for good.
const MAX_UNPAID_CONTACT_ADDRESSES = 20;

type ReceiveContactsMessageThunkParams = {
    staticSessionId: StaticSessionId;
    message: ContactsMessage;
};

type ReceiveContactsMessageThunkState = DeviceRootState & SuiteSyncDataRootState;

type ReceiveContactsMessageThunkDeps = ContactsStorageDeps & ContactsMessagingServiceDeps;

/**
 * What arrived in the wallet's inbox: a request a contact's hot key signed waits for its answer,
 * an address a contact's Trezor attested is kept for the send form (if the wallet has the
 * contact).
 */
export const receiveContactsMessageThunk = createThunk<
    Result<void, ContactsError>,
    ReceiveContactsMessageThunkParams,
    { state: ReceiveContactsMessageThunkState; extra: ReceiveContactsMessageThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/receiveContactsMessageThunk`,
    async ({ staticSessionId, message }, { dispatch, getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        // The inbox closes when another wallet is selected; a message on its way is dropped.
        if (!contactsDevice.success || contactsDevice.payload.staticSessionId !== staticSessionId) {
            return ok();
        }

        switch (message.type) {
            case 'AddressRequest': {
                const { contactId, slip44 } = message;
                const messenger = extra.services.contactsMessaging.get(staticSessionId);

                // Only a contact is ever answered, so nobody else's request is kept, or costs
                // the relays a query. A request the relays replay from before the inbox's window
                // is not answered again either.
                if (
                    !messenger ||
                    !findContact(getState(), staticSessionId, contactId) ||
                    message.requestedAt < getNowSeconds() - CONTACTS_INBOX_WINDOW_SECONDS
                ) {
                    return ok();
                }

                // Anyone can write to the hot key and name any contact's ID.
                const isAuthentic = await messenger.isAddressRequestAuthentic(message);

                // The inbox may have closed while the relays answered.
                if (
                    !isAuthentic ||
                    extra.services.contactsMessaging.get(staticSessionId) !== messenger
                ) {
                    return ok();
                }

                dispatch(
                    contactsActions.receiveAddressRequest({
                        staticSessionId,
                        contactId,
                        slip44,
                        // Never later than now: once answered, a request the requester's clock
                        // dated ahead would keep every later one settled.
                        requestedAt: Math.min(message.requestedAt, getNowSeconds()),
                        // As the requester made it: they check the token against their own time.
                        ticket: { requestedAt: message.requestedAt, token: message.token },
                    }),
                );

                return ok();
            }
            case 'Address': {
                const { contactId, slip44, address, pubkey } = message.share;
                const isRequested = extra.services.contactsMessaging
                    .get(staticSessionId)
                    ?.isOwnAddressRequest({
                        contactPubkey: pubkey,
                        slip44,
                        ticket: message.ticket,
                    });

                // An attestation says whose the address is, not whom the contact gave it to.
                // Without the wallet's own ticket, someone else who got it has passed it on.
                if (!isRequested) {
                    return ok();
                }

                const contactAddresses = selectSuiteSyncContactAddresses(
                    getState(),
                    parseStaticSessionId(staticSessionId).walletDescriptor,
                ).filter(
                    contactAddress =>
                        contactAddress.contactId === contactId && contactAddress.slip44 === slip44,
                );
                // The relays replay the inbox on every start; a kept address is not written again.
                const isKnown = contactAddresses.some(
                    contactAddress => contactAddress.address === address,
                );
                const unpaidCount = contactAddresses.filter(
                    contactAddress => !contactAddress.isSpent,
                ).length;

                if (isKnown || unpaidCount >= MAX_UNPAID_CONTACT_ADDRESSES) {
                    return ok();
                }

                const added = await dispatch(
                    addContactAddressThunk({ share: message.share }),
                ).unwrap();

                return added;
            }
            default:
                return exhaustive(message);
        }
    },
);

type StartContactsMessagingThunkParams = {
    relayUrls: string[];
};

type StartContactsMessagingThunkState = EnsureContactIdentityThunkState &
    ReceiveContactsMessageThunkState;

type StartContactsMessagingThunkDeps = ContactsMessagingServiceDeps &
    ReceiveContactsMessageThunkDeps;

/** What the messaging thunks need between them. */
export type ContactsMessagingThunkDeps = StartContactsMessagingThunkDeps;

/**
 * Opens the selected wallet's inbox on the relays. The Trezor gives the wallet's contact ID, then derives
 * the hot key, both silently; the key never enters the store, only the messenger that holds it
 * does, as a service. Whether the hot key is attested stays unknown until a relay sent all it
 * stores; until then, every relay that connects is a reason to ask again. Why the inbox did not
 * open stays in the store until it starts again.
 */
export const startContactsMessagingThunk = createThunk<
    Result<void, ContactsError>,
    StartContactsMessagingThunkParams,
    { state: StartContactsMessagingThunkState; extra: StartContactsMessagingThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/startContactsMessagingThunk`,
    async ({ relayUrls }, { dispatch, getState, extra, signal }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;

        dispatch(contactsActions.setMessagingError({ staticSessionId, error: undefined }));

        // Kept for the Contacts page to show. A start the keeper aborted waits for no one, and the start
        // that replaced it reports its own outcome.
        const fail = (error: ContactsError) => {
            if (!signal.aborted) {
                dispatch(contactsActions.setMessagingError({ staticSessionId, error }));
            }

            return err(error);
        };

        if (relayUrls.length === 0) {
            return fail({ type: 'MessagingUnavailable' });
        }

        const identity = await dispatch(
            ensureContactIdentityThunk({ contactsDevice: contactsDevice.payload }),
        ).unwrap();

        if (!identity.success) {
            return fail(identity.error);
        }

        // Asking for the hot key now would queue it, with the old wallet's state, ahead of the
        // start that replaced this one.
        if (signal.aborted) {
            return err({ type: 'Cancelled' });
        }

        const identityPubkey = decodeContactId(identity.payload);
        const response = await TrezorConnect.cipherKeyValue({
            device: getConnectDevice(contactsDevice.payload),
            ...CONTACTS_HOT_KEY_CIPHER_KEY_VALUE,
        });

        if (!response.success) {
            return fail(getContactsErrorFromConnect(response.error));
        }

        const hotKey = getContactsHotKey(response.payload.value);

        if (!identityPubkey.success || !hotKey.success) {
            return fail({ type: 'DeviceFailed', message: 'The Trezor returned no messaging key' });
        }

        // The page closed or another wallet was selected while the Trezor answered.
        if (signal.aborted) {
            hotKey.payload.secretKey.fill(0);

            return err({ type: 'Cancelled' });
        }

        dispatch(
            contactsActions.setMessaging({
                staticSessionId,
                messaging: { relayCount: relayUrls.length, connectedRelayCount: 0 },
            }),
        );

        let isCheckingHotKey = false;
        const checkHotKey = async (messenger: WalletContactsMessenger) => {
            if (isCheckingHotKey) {
                return;
            }

            isCheckingHotKey = true;
            const isHotKeyAttested = await messenger.isHotKeyAttested();
            isCheckingHotKey = false;

            if (
                isHotKeyAttested !== undefined &&
                extra.services.contactsMessaging.get(staticSessionId) === messenger
            ) {
                dispatch(contactsActions.setHotKeyAttested({ staticSessionId, isHotKeyAttested }));
            }
        };

        const messenger = extra.services.contactsMessaging.start({
            staticSessionId,
            relayUrls,
            identityPubkey: identityPubkey.payload,
            hotKey: hotKey.payload,
            onMessage: message => {
                dispatch(receiveContactsMessageThunk({ staticSessionId, message }));
            },
            onStatusChange: connectedRelayCount => {
                dispatch(
                    contactsActions.setMessagingRelayStatus({
                        staticSessionId,
                        connectedRelayCount,
                    }),
                );

                const running = extra.services.contactsMessaging.get(staticSessionId);
                const isHotKeyKnown =
                    selectContactsMessaging(getState(), staticSessionId)?.isHotKeyAttested !==
                    undefined;

                if (connectedRelayCount > 0 && running && !isHotKeyKnown) {
                    checkHotKey(running);
                }
            },
        });

        await checkHotKey(messenger);

        return ok();
    },
);

type StopContactsMessagingThunkParams = {
    staticSessionId: StaticSessionId;
};

type StopContactsMessagingThunkDeps = ContactsMessagingServiceDeps;

/** Closes the wallet's inbox and forgets its hot key. */
export const stopContactsMessagingThunk = createThunk<
    void,
    StopContactsMessagingThunkParams,
    { extra: StopContactsMessagingThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/stopContactsMessagingThunk`,
    ({ staticSessionId }, { dispatch, extra }) => {
        extra.services.contactsMessaging.stop(staticSessionId);
        dispatch(contactsActions.setMessaging({ staticSessionId, messaging: undefined }));
    },
);

type PublishContactsHotKeyThunkState = DeviceRootState;

type PublishContactsHotKeyThunkDeps = ContactsMessagingServiceDeps;

/**
 * Has the wallet's identity attest its hot key, on the Trezor (one confirmation), and publishes
 * the attestation, so contacts can reach the wallet.
 */
export const publishContactsHotKeyThunk = createThunk<
    Result<void, ContactsError>,
    void,
    { state: PublishContactsHotKeyThunkState; extra: PublishContactsHotKeyThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/publishContactsHotKeyThunk`,
    async (_, { dispatch, getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;
        const messenger = extra.services.contactsMessaging.get(staticSessionId);

        if (!messenger) {
            return err({ type: 'MessagingUnavailable' });
        }

        const response = await TrezorConnect.contactAttestMessagingKey({
            device: getConnectDevice(contactsDevice.payload),
            messagingPubkey: messenger.hotPubkey,
            __experimental: true,
        });

        if (!response.success) {
            return err(getContactsErrorFromConnect(response.error));
        }

        const published = await messenger.publishHotKeyAttestation(response.payload.signature);

        if (!published.success) {
            return err(
                published.error === 'NotDelivered'
                    ? { type: 'MessageNotDelivered' }
                    : { type: 'DeviceFailed', message: 'The Trezor signed for another identity' },
            );
        }

        dispatch(contactsActions.setHotKeyAttested({ staticSessionId, isHotKeyAttested: true }));

        return ok();
    },
);

type RequestContactAddressThunkParams = {
    contactId: string;
    slip44: number;
};

type RequestContactAddressThunkState = DeviceRootState & ContactsRootState & SuiteSyncDataRootState;

type RequestContactAddressThunkDeps = ContactsMessagingServiceDeps;

/** Asks a contact, over the relays, for an address their Trezor attests. */
export const requestContactAddressThunk = createThunk<
    Result<void, ContactsError>,
    RequestContactAddressThunkParams,
    { state: RequestContactAddressThunkState; extra: RequestContactAddressThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/requestContactAddressThunk`,
    async ({ contactId, slip44 }, { getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;
        const messenger = extra.services.contactsMessaging.get(staticSessionId);
        const ownContactId = selectContactsIdentityContactId(getState(), staticSessionId);

        if (!messenger || ownContactId === undefined) {
            return err({ type: 'MessagingUnavailable' });
        }

        const contactPubkey = decodeContactId(contactId);

        if (!contactPubkey.success || !findContact(getState(), staticSessionId, contactId)) {
            return err({ type: 'UnknownContact' });
        }

        if (!CONTACTS_SLIP44S.includes(slip44)) {
            return err({ type: 'UnsupportedAccount' });
        }

        const isHotKeyAttested = selectContactsMessaging(
            getState(),
            staticSessionId,
        )?.isHotKeyAttested;

        // The relays have not said yet whether the hot key is attested, so the inbox is not ready.
        if (isHotKeyAttested === undefined) {
            return err({ type: 'MessagingUnavailable' });
        }

        // The contact replies to this hot key; without its attestation they would not find it.
        if (!isHotKeyAttested) {
            return err({ type: 'HotKeyNotPublished' });
        }

        const recipientHotPubkey = await messenger.fetchHotKey(contactPubkey.payload);

        if (recipientHotPubkey === undefined) {
            return err({ type: 'ContactNotReachable' });
        }

        const sent = await messenger.requestAddress({
            contactPubkey: contactPubkey.payload,
            recipientHotPubkey,
            contactId: ownContactId,
            slip44,
        });

        return sent.success ? ok() : err({ type: 'MessageNotDelivered' });
    },
);

type FetchContactHotKeyThunkParams = {
    contactId: string;
};

type FetchContactHotKeyThunkState = DeviceRootState;

type FetchContactHotKeyThunkDeps = ContactsMessagingServiceDeps;

/** The hot key a requester's identity attested: an address goes there, never to a key a request names. */
export const fetchContactHotKeyThunk = createThunk<
    Result<string, ContactsError>,
    FetchContactHotKeyThunkParams,
    { state: FetchContactHotKeyThunkState; extra: FetchContactHotKeyThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/fetchContactHotKeyThunk`,
    async ({ contactId }, { getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const messenger = extra.services.contactsMessaging.get(
            contactsDevice.payload.staticSessionId,
        );

        if (!messenger) {
            return err({ type: 'MessagingUnavailable' });
        }

        const pubkey = decodeContactId(contactId);
        const hotPubkey = pubkey.success ? await messenger.fetchHotKey(pubkey.payload) : undefined;

        return hotPubkey === undefined ? err({ type: 'ContactNotReachable' }) : ok(hotPubkey);
    },
);

type SendContactAddressThunkParams = {
    /** Whose request the address answers. */
    contactId: string;
    slip44: number;
    /** `requestedAt` of the request the address answers. */
    requestedAt: number;
    recipientHotPubkey: string;
    share: ContactAddressShare;
};

type SendContactAddressThunkState = DeviceRootState & ContactsRootState;

type SendContactAddressThunkDeps = ContactsMessagingServiceDeps;

/** Sends an attested address to the requester and settles their request once it went out. */
export const sendContactAddressThunk = createThunk<
    Result<void, ContactsError>,
    SendContactAddressThunkParams,
    { state: SendContactAddressThunkState; extra: SendContactAddressThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/sendContactAddressThunk`,
    async (
        { contactId, slip44, requestedAt, recipientHotPubkey, share },
        { dispatch, getState, extra },
    ) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;
        const messenger = extra.services.contactsMessaging.get(staticSessionId);

        if (!messenger) {
            return err({ type: 'MessagingUnavailable' });
        }

        // The newest request's ticket: an answer to an older one would not pass for it.
        const request = selectContactAddressRequests(getState(), staticSessionId).find(
            candidate => candidate.contactId === contactId && candidate.slip44 === slip44,
        );

        if (!request) {
            return err({ type: 'MessagingUnavailable' });
        }

        const sent = await messenger.send({
            recipientHotPubkey,
            message: { type: 'Address', share, ticket: request.ticket },
        });

        if (!sent.success) {
            return err({ type: 'MessageNotDelivered' });
        }

        dispatch(
            contactsActions.handleAddressRequest({
                staticSessionId,
                contactId,
                slip44,
                requestedAt,
            }),
        );

        return ok();
    },
);
