import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { type StaticSessionId } from '@trezor/connect';

export type ContactsWalletState = {
    /** The wallet's own contact identity, `contact1…`, as its Trezor returned it. */
    identityContactId?: string;
};

export type ContactsState = {
    wallets: Partial<Record<StaticSessionId, ContactsWalletState>>;
};

export type ContactsRootState = {
    contacts: ContactsState;
};

type WalletPayload = { staticSessionId: StaticSessionId };

export const contactsInitialState: ContactsState = {
    wallets: {},
};

const getWallet = (state: ContactsState, staticSessionId: StaticSessionId) => {
    const wallet = state.wallets[staticSessionId] ?? {};
    state.wallets[staticSessionId] = wallet;

    return wallet;
};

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
    },
});

export const contactsActions = contactsSlice.actions;
export const contactsReducer = contactsSlice.reducer;

export const selectContactsIdentityContactId = (
    state: ContactsRootState,
    staticSessionId: StaticSessionId,
) => state.contacts.wallets[staticSessionId]?.identityContactId;
