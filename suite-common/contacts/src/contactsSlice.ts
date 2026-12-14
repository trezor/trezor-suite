import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { type StaticSessionId } from '@trezor/connect';

import { type ContactsError } from './contactsErrors';

/**
 * What the Trezor did with the last contact write from this Suite: `written` means it is in the
 * WARD, `queued` that the Trezor holds the change until wardd publishes it.
 */
export type ContactWardStatus = 'written' | 'queued';

/** The wallet's inbox on the nostr relays, while it is open. */
export type ContactsMessagingState = {
    relayCount: number;
    connectedRelayCount: number;
    /** Whether contacts find the wallet's hot key by its npub; unknown until the relays answer. */
    isHotKeyAttested?: boolean;
};

/** A contact's request for an address of the wallet. */
export type ContactAddressRequest = {
    /** The requester's npub, as the request names it; nothing proves it. */
    npub: string;
    slip44: number;
    /**
     * When the newest request was sent, by the requester's clock but never later than it arrived,
     * in seconds.
     */
    requestedAt: number;
    /** `requestedAt` of the request the wallet answered or dismissed last. */
    handledAt?: number;
    /** `requestedAt` of the request the automatic answer took up last. */
    autoAnswerAt?: number;
    /** Why that automatic answer failed. */
    autoAnswerError?: ContactsError;
};

export type ContactsWalletState = {
    /** The wallet's own contact identity, `npub1…`, as its Trezor returned it. */
    identityNpub?: string;
    /** By npub; only this session's writes, the WARD itself is the record. */
    wardStatuses: Record<string, ContactWardStatus>;
    messaging?: ContactsMessagingState;
    /** Why the inbox did not open the last time it started; cleared when it starts again. */
    messagingError?: ContactsError;
    /** Raised by `retryContactsMessaging`, so ContactsInboxKeeper starts the inbox again. */
    messagingRetryCount?: number;
    /** Whether the user hid the contacts setup, this session; unset until they hide or show it. */
    isSetupHidden?: boolean;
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

type AddressRequestPayload = WalletPayload & Pick<ContactAddressRequest, 'npub' | 'slip44'>;

export const contactsInitialState: ContactsState = {
    wallets: {},
};

const getWallet = (state: ContactsState, staticSessionId: StaticSessionId) => {
    const wallet = state.wallets[staticSessionId] ?? { wardStatuses: {} };
    state.wallets[staticSessionId] = wallet;

    return wallet;
};

const findAddressRequest = (state: ContactsState, payload: AddressRequestPayload) =>
    getWallet(state, payload.staticSessionId).addressRequests?.find(
        ({ npub, slip44 }) => npub === payload.npub && slip44 === payload.slip44,
    );

const contactsSlice = createSlice({
    name: 'contacts',
    initialState: contactsInitialState,
    reducers: {
        setIdentityNpub: (
            state: ContactsState,
            { payload }: PayloadAction<WalletPayload & { npub: string }>,
        ) => {
            getWallet(state, payload.staticSessionId).identityNpub = payload.npub;
        },
        /** A flush that leaves the Trezor's queue empty publishes every name it held. */
        setQueuedWardStatusesWritten: (
            state: ContactsState,
            { payload }: PayloadAction<WalletPayload>,
        ) => {
            const { wardStatuses } = getWallet(state, payload.staticSessionId);

            for (const npub of Object.keys(wardStatuses)) {
                wardStatuses[npub] = 'written';
            }
        },
        setWardStatus: (
            state: ContactsState,
            {
                payload,
            }: PayloadAction<
                WalletPayload & { npub: string; status: ContactWardStatus | undefined }
            >,
        ) => {
            const { wardStatuses } = getWallet(state, payload.staticSessionId);

            if (payload.status === undefined) {
                delete wardStatuses[payload.npub];
            } else {
                wardStatuses[payload.npub] = payload.status;
            }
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
        setSetupHidden: (
            state: ContactsState,
            { payload }: PayloadAction<WalletPayload & { isHidden: boolean }>,
        ) => {
            getWallet(state, payload.staticSessionId).isSetupHidden = payload.isHidden;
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
            { payload }: PayloadAction<AddressRequestPayload & { requestedAt: number }>,
        ) => {
            const wallet = getWallet(state, payload.staticSessionId);
            const requests = wallet.addressRequests ?? [];
            const request = requests.find(
                ({ npub, slip44 }) => npub === payload.npub && slip44 === payload.slip44,
            );

            if (!request) {
                const { npub, slip44, requestedAt } = payload;
                wallet.addressRequests = [...requests, { npub, slip44, requestedAt }];
            } else if (payload.requestedAt > request.requestedAt) {
                request.requestedAt = payload.requestedAt;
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

export const setContactsSetupHidden = contactsActions.setSetupHidden;

export const selectContactsIdentityNpub = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
) => state.contacts.wallets[staticSessionId]?.identityNpub;

const EMPTY_WARD_STATUSES: Record<string, ContactWardStatus> = {};

/** By npub; see `selectContactWardStatus`. */
export const selectContactWardStatuses = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
): Record<string, ContactWardStatus> =>
    state.contacts.wallets[staticSessionId]?.wardStatuses ?? EMPTY_WARD_STATUSES;

export const selectContactWardStatus = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
    npub: string,
): ContactWardStatus | undefined => state.contacts.wallets[staticSessionId]?.wardStatuses[npub];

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

export const selectIsContactsSetupHidden = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
) => state.contacts.wallets[staticSessionId]?.isSetupHidden;

const EMPTY_ADDRESS_REQUESTS: ContactAddressRequest[] = [];

export const selectContactAddressRequests = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
): ContactAddressRequest[] =>
    state.contacts.wallets[staticSessionId]?.addressRequests ?? EMPTY_ADDRESS_REQUESTS;

/** Whether the request came after the wallet last answered or dismissed that contact's request. */
export const isContactAddressRequestPending = ({ requestedAt, handledAt }: ContactAddressRequest) =>
    handledAt === undefined || requestedAt > handledAt;

/** Whether the automatic answer is sending addresses for the request right now. */
export const isContactAddressRequestAutoAnswering = (request: ContactAddressRequest) =>
    request.autoAnswerAt === request.requestedAt &&
    request.autoAnswerError === undefined &&
    isContactAddressRequestPending(request);
