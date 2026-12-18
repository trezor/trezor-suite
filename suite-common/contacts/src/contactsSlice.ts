import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { type StaticSessionId } from '@trezor/connect';

import { type ContactsError } from './contactsErrors';
import { type ContactAddressRequestTicket } from './contactsMessages';

/** The wallet's inbox on the nostr relays, while it is open. */
export type ContactsMessagingState = {
    relayCount: number;
    connectedRelayCount: number;
    /** Whether contacts find the wallet's hot key by its contact ID; unknown until the relays answer. */
    isHotKeyAttested?: boolean;
};

/** A contact's request for an address of the wallet. */
export type ContactAddressRequest = {
    /** The requester's contact ID; the hot key its identity attested signed the request. */
    contactId: string;
    slip44: number;
    /**
     * When the newest request was sent, by the requester's clock but never later than it arrived,
     * in seconds.
     */
    requestedAt: number;
    /** The newest request's ticket, which its answer returns. */
    ticket: ContactAddressRequestTicket;
    /** `requestedAt` of the request the wallet answered last. */
    handledAt?: number;
    /** `requestedAt` of the request the automatic answer took up last. */
    autoAnswerAt?: number;
    /** Why that automatic answer failed. */
    autoAnswerError?: ContactsError;
};

export type ContactsWalletState = {
    /** The wallet's own contact identity, `contact1…`, as its Trezor returned it. */
    identityContactId?: string;
    messaging?: ContactsMessagingState;
    /** Why the inbox did not open the last time it started; cleared when it starts again. */
    messagingError?: ContactsError;
    /** Raised by `retryContactsMessaging`, so ContactsInboxKeeper starts the inbox again. */
    messagingRetryCount?: number;
    /** One per requester and network; this session only, the relays replay the rest. */
    addressRequests?: ContactAddressRequest[];
};

export type ContactsState = {
    wallets: Partial<Record<StaticSessionId, ContactsWalletState>>;
};

export type ContactsRootState = {
    contacts: ContactsState;
};

type WalletPayload = { staticSessionId: StaticSessionId };

type AddressRequestPayload = WalletPayload & Pick<ContactAddressRequest, 'contactId' | 'slip44'>;

export const contactsInitialState: ContactsState = {
    wallets: {},
};

const getWallet = (state: ContactsState, staticSessionId: StaticSessionId) => {
    const wallet = state.wallets[staticSessionId] ?? {};
    state.wallets[staticSessionId] = wallet;

    return wallet;
};

const findAddressRequest = (state: ContactsState, payload: AddressRequestPayload) =>
    getWallet(state, payload.staticSessionId).addressRequests?.find(
        ({ contactId, slip44 }) => contactId === payload.contactId && slip44 === payload.slip44,
    );

const contactsSlice = createSlice({
    name: 'contacts',
    initialState: contactsInitialState,
    reducers: {
        setIdentityContactId: (
            state: ContactsState,
            { payload }: PayloadAction<WalletPayload & { contactId: string }>,
        ) => {
            getWallet(state, payload.staticSessionId).identityContactId = payload.contactId;
        },
        setMessaging: (
            state: ContactsState,
            {
                payload,
            }: PayloadAction<WalletPayload & { messaging: ContactsMessagingState | undefined }>,
        ) => {
            const wallet = getWallet(state, payload.staticSessionId);

            wallet.messaging = payload.messaging;

            // Each start of the inbox gives a failed automatic answer one more try, and no more.
            if (payload.messaging) {
                wallet.addressRequests?.forEach(request => {
                    request.autoAnswerAt = undefined;
                    request.autoAnswerError = undefined;
                });
            }
        },
        setMessagingError: (
            state: ContactsState,
            { payload }: PayloadAction<WalletPayload & { error: ContactsError | undefined }>,
        ) => {
            getWallet(state, payload.staticSessionId).messagingError = payload.error;
        },
        retryMessaging: (state: ContactsState, { payload }: PayloadAction<WalletPayload>) => {
            const wallet = getWallet(state, payload.staticSessionId);

            wallet.messagingError = undefined;
            wallet.messagingRetryCount = (wallet.messagingRetryCount ?? 0) + 1;
        },
        setMessagingRelayStatus: (
            state: ContactsState,
            { payload }: PayloadAction<WalletPayload & { connectedRelayCount: number }>,
        ) => {
            const { messaging } = getWallet(state, payload.staticSessionId);

            if (messaging) messaging.connectedRelayCount = payload.connectedRelayCount;
        },
        setHotKeyAttested: (
            state: ContactsState,
            { payload }: PayloadAction<WalletPayload & { isHotKeyAttested: boolean }>,
        ) => {
            const { messaging } = getWallet(state, payload.staticSessionId);

            if (messaging) messaging.isHotKeyAttested = payload.isHotKeyAttested;
        },
        receiveAddressRequest: (
            state: ContactsState,
            {
                payload,
            }: PayloadAction<
                AddressRequestPayload & Pick<ContactAddressRequest, 'requestedAt' | 'ticket'>
            >,
        ) => {
            const wallet = getWallet(state, payload.staticSessionId);
            const requests = wallet.addressRequests ?? [];
            const request = requests.find(
                ({ contactId, slip44 }) =>
                    contactId === payload.contactId && slip44 === payload.slip44,
            );

            if (!request) {
                const { contactId, slip44, requestedAt, ticket } = payload;
                wallet.addressRequests = [...requests, { contactId, slip44, requestedAt, ticket }];
            } else if (payload.requestedAt > request.requestedAt) {
                request.requestedAt = payload.requestedAt;
                request.ticket = payload.ticket;
            }
        },
        /**
         * Settles the request up to `requestedAt`, the newest one if not given. An answer passes
         * the request it was for, so one that arrived meanwhile stays pending.
         */
        handleAddressRequest: (
            state: ContactsState,
            { payload }: PayloadAction<AddressRequestPayload & { requestedAt?: number }>,
        ) => {
            const request = findAddressRequest(state, payload);

            if (request) {
                request.handledAt = Math.max(
                    request.handledAt ?? 0,
                    payload.requestedAt ?? request.requestedAt,
                );
                request.autoAnswerError = undefined;
            }
        },
        startAutoAnswer: (
            state: ContactsState,
            { payload }: PayloadAction<AddressRequestPayload>,
        ) => {
            const request = findAddressRequest(state, payload);

            if (request) {
                request.autoAnswerAt = request.requestedAt;
                request.autoAnswerError = undefined;
            }
        },
        failAutoAnswer: (
            state: ContactsState,
            {
                payload,
            }: PayloadAction<AddressRequestPayload & { requestedAt: number; error: ContactsError }>,
        ) => {
            const request = findAddressRequest(state, payload);

            // A newer request started its own attempt, which this failure says nothing about.
            if (request?.autoAnswerAt === payload.requestedAt) {
                request.autoAnswerError = payload.error;
            }
        },
    },
});

export const contactsActions = contactsSlice.actions;
export const contactsReducer = contactsSlice.reducer;

/** Has ContactsInboxKeeper start the wallet's inbox again, after it failed to open. */
export const retryContactsMessaging = contactsActions.retryMessaging;

/** Marks the request as taken up by the automatic answer, which tries each request once. */
export const startContactAddressRequestAutoAnswer = contactsActions.startAutoAnswer;

/** Keeps why the automatic answer to the request made at `requestedAt` failed. */
export const failContactAddressRequestAutoAnswer = contactsActions.failAutoAnswer;

export const settleContactAddressRequest = contactsActions.handleAddressRequest;

export const selectContactsIdentityContactId = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
) => state.contacts.wallets[staticSessionId]?.identityContactId;

export const selectContactsMessaging = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
) => state.contacts.wallets[staticSessionId]?.messaging;

export const selectContactsMessagingError = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
) => state.contacts.wallets[staticSessionId]?.messagingError;

export const selectContactsMessagingRetryCount = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
) => state.contacts.wallets[staticSessionId]?.messagingRetryCount ?? 0;

const EMPTY_ADDRESS_REQUESTS: ContactAddressRequest[] = [];

export const selectContactAddressRequests = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
): ContactAddressRequest[] =>
    state.contacts.wallets[staticSessionId]?.addressRequests ?? EMPTY_ADDRESS_REQUESTS;

/** Whether the request came after the wallet last answered that contact's request. */
export const isContactAddressRequestPending = ({ requestedAt, handledAt }: ContactAddressRequest) =>
    handledAt === undefined || requestedAt > handledAt;
