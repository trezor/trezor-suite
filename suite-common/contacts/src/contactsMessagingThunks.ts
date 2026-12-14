import { type DeviceRootState } from '@suite-common/device';
import {
    type SuiteSyncDataRootState,
    selectSuiteSyncContactAddresses,
} from '@suite-common/suite-sync';
import TrezorConnect, { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { type Result, err, exhaustive, ok } from '@trezor/type-utils';

import { type ContactAddressShare, serializeContactAddressShare } from './contactAddressShare';
import { addContactAddressThunk } from './contactAddressThunks';
import { CONTACTS_SLIP44S } from './contactPayments';
import { type ContactsError, getContactsErrorFromConnect } from './contactsErrors';
import {
    CONTACTS_HOT_KEY_CIPHER_KEY_VALUE,
    getContactsHotKey,
    getHotKeyAttestationDraft,
} from './contactsHotKey';
import { type ContactsMessage } from './contactsMessages';
import {
    type ContactsRootState,
    contactsActions,
    selectContactsIdentityNpub,
    selectContactsMessaging,
} from './contactsSlice';
import {
    CONTACTS_ACTION_PREFIX,
    CONTACTS_IDENTITY_PATH,
    type ContactsStorageDeps,
    findContact,
    getConnectDevice,
    getContactsDevice,
    getNowSeconds,
} from './contactsThunkHelpers';
import { type EnsureContactIdentityThunkState, ensureContactIdentityThunk } from './contactsThunks';
import { type ContactsMessagingDep, type WalletContactsMessenger } from './createContactsMessaging';
import { decodeNpub } from './npub';

export type ContactsMessagingServiceDeps = WithServices<ContactsMessagingDep>;

type ReceiveContactsMessageThunkParams = {
    staticSessionId: StaticSessionId;
    message: ContactsMessage;
    createdAt: number;
};

type ReceiveContactsMessageThunkState = DeviceRootState & SuiteSyncDataRootState;

type ReceiveContactsMessageThunkDeps = ContactsStorageDeps;

/**
 * What arrived in the wallet's inbox: a request goes to the inbox list, an address a contact's
 * Trezor attested is kept for the send form (if the wallet has the contact).
 */
export const receiveContactsMessageThunk = createThunk<
    Result<void, ContactsError>,
    ReceiveContactsMessageThunkParams,
    { state: ReceiveContactsMessageThunkState; extra: ReceiveContactsMessageThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/receiveContactsMessageThunk`,
    async ({ staticSessionId, message, createdAt }, { dispatch, getState }) => {
        const contactsDevice = getContactsDevice(getState());

        // The inbox closes when another wallet is selected; a message on its way is dropped.
        if (!contactsDevice.success || contactsDevice.payload.staticSessionId !== staticSessionId) {
            return ok();
        }

        switch (message.type) {
            case 'AddressRequest': {
                const { npub, slip44 } = message;

                dispatch(
                    contactsActions.receiveAddressRequest({
                        staticSessionId,
                        npub,
                        slip44,
                        // Never later than now: once answered, a request the requester's clock
                        // dated ahead would keep every later one settled.
                        requestedAt: Math.min(createdAt, getNowSeconds()),
                    }),
                );

                return ok();
            }
            case 'Address': {
                const { npub, slip44, address } = message.share;
                // The relays replay the inbox on every start; a kept address is not written again.
                const isKnown = selectSuiteSyncContactAddresses(
                    getState(),
                    parseStaticSessionId(staticSessionId).walletDescriptor,
                ).some(
                    contactAddress =>
                        contactAddress.npub === npub &&
                        contactAddress.slip44 === slip44 &&
                        contactAddress.address === address,
                );

                if (isKnown) {
                    return ok();
                }

                const added = await dispatch(
                    addContactAddressThunk({
                        npub,
                        text: serializeContactAddressShare(message.share),
                    }),
                ).unwrap();

                return added.success ? ok() : added;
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
 * Opens the selected wallet's inbox on the relays. The Trezor gives the wallet's npub, then derives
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

        // Kept for the setup to show. A start the keeper aborted waits for no one, and the start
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

        const identityPubkey = decodeNpub(identity.payload);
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
            onMessage: received => {
                dispatch(receiveContactsMessageThunk({ staticSessionId, ...received }));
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
 * Has the wallet's identity attest its hot key, on the Trezor (one confirmation of a nostr
 * event), and publishes it, so contacts can reach the wallet.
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

        const draft = getHotKeyAttestationDraft({
            hotPubkey: messenger.hotPubkey,
            createdAt: getNowSeconds(),
        });
        const response = await TrezorConnect.nostrSignEvent({
            device: getConnectDevice(contactsDevice.payload),
            path: CONTACTS_IDENTITY_PATH,
            created_at: draft.created_at,
            kind: draft.kind,
            tags: [],
            content: draft.content,
            __experimental: true,
        });

        if (!response.success) {
            return err(getContactsErrorFromConnect(response.error));
        }

        const { pubkey, id, signature } = response.payload;
        const published = await messenger.publishHotKeyAttestation({
            ...draft,
            pubkey,
            id,
            sig: signature,
        });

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
    npub: string;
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
    async ({ npub, slip44 }, { getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;
        const messenger = extra.services.contactsMessaging.get(staticSessionId);
        const ownNpub = selectContactsIdentityNpub(getState(), staticSessionId);

        if (!messenger || ownNpub === undefined) {
            return err({ type: 'MessagingUnavailable' });
        }

        const contactPubkey = decodeNpub(npub);

        if (!contactPubkey.success || !findContact(getState(), staticSessionId, npub)) {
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

        const sent = await messenger.send({
            recipientHotPubkey,
            message: { type: 'AddressRequest', npub: ownNpub, slip44 },
        });

        return sent.success ? ok() : err({ type: 'MessageNotDelivered' });
    },
);

type FetchContactHotKeyThunkParams = {
    npub: string;
};

type FetchContactHotKeyThunkState = DeviceRootState;

type FetchContactHotKeyThunkDeps = ContactsMessagingServiceDeps;

/** The hot key a requester's identity attested: an address goes there, never to a key a request names. */
export const fetchContactHotKeyThunk = createThunk<
    Result<string, ContactsError>,
    FetchContactHotKeyThunkParams,
    { state: FetchContactHotKeyThunkState; extra: FetchContactHotKeyThunkDeps }
>(`${CONTACTS_ACTION_PREFIX}/fetchContactHotKeyThunk`, async ({ npub }, { getState, extra }) => {
    const contactsDevice = getContactsDevice(getState());

    if (!contactsDevice.success) {
        return contactsDevice;
    }

    const messenger = extra.services.contactsMessaging.get(contactsDevice.payload.staticSessionId);

    if (!messenger) {
        return err({ type: 'MessagingUnavailable' });
    }

    const pubkey = decodeNpub(npub);
    const hotPubkey = pubkey.success ? await messenger.fetchHotKey(pubkey.payload) : undefined;

    return hotPubkey === undefined ? err({ type: 'ContactNotReachable' }) : ok(hotPubkey);
});

type SendContactAddressesThunkParams = {
    /** Whose request the addresses answer. */
    npub: string;
    slip44: number;
    /** `requestedAt` of the request the addresses answer; the newest one if not given. */
    requestedAt?: number;
    recipientHotPubkey: string;
    shares: ContactAddressShare[];
};

type SendContactAddressesThunkState = DeviceRootState;

type SendContactAddressesThunkDeps = ContactsMessagingServiceDeps;

/**
 * Sends attested addresses to the requester, one message each, and settles their request once
 * all of them went out, so an answer sent only in part leaves it pending.
 */
export const sendContactAddressesThunk = createThunk<
    Result<void, ContactsError>,
    SendContactAddressesThunkParams,
    { state: SendContactAddressesThunkState; extra: SendContactAddressesThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/sendContactAddressesThunk`,
    async (
        { npub, slip44, requestedAt, recipientHotPubkey, shares },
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

        for (const share of shares) {
            const sent = await messenger.send({
                recipientHotPubkey,
                message: { type: 'Address', share },
            });

            if (!sent.success) {
                return err({ type: 'MessageNotDelivered' });
            }
        }

        dispatch(
            contactsActions.handleAddressRequest({ staticSessionId, npub, slip44, requestedAt }),
        );

        return ok();
    },
);

type DismissContactAddressRequestThunkParams = {
    npub: string;
    slip44: number;
};

type DismissContactAddressRequestThunkState = DeviceRootState;

/** Hides a request until the contact asks again. */
export const dismissContactAddressRequestThunk = createThunk<
    void,
    DismissContactAddressRequestThunkParams,
    { state: DismissContactAddressRequestThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/dismissContactAddressRequestThunk`,
    ({ npub, slip44 }, { dispatch, getState }) => {
        const contactsDevice = getContactsDevice(getState());

        if (contactsDevice.success) {
            const { staticSessionId } = contactsDevice.payload;

            dispatch(contactsActions.handleAddressRequest({ staticSessionId, npub, slip44 }));
        }
    },
);
