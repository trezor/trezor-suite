import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import {
    type SuiteSyncAccount,
    type SuiteSyncAddress,
    type SuiteSyncContact,
    type SuiteSyncContactAddress,
    type SuiteSyncIssuedContactAddress,
    type SuiteSyncOutput,
    type SuiteSyncWallet,
} from '@suite-common/suite-sync-storage';
import type { WalletDescriptor } from '@trezor/device-utils';

export type WalletData = {
    wallet: SuiteSyncWallet;
    accounts: Record<SuiteSyncAccount['id'], SuiteSyncAccount>;
    addresses: Record<SuiteSyncAddress['address'], SuiteSyncAddress>;
    outputs: Record<SuiteSyncOutput['id'], SuiteSyncOutput>;
    contacts: Record<SuiteSyncContact['id'], SuiteSyncContact>;
    contactAddresses: Record<SuiteSyncContactAddress['id'], SuiteSyncContactAddress>;
    /** Undefined until the table's first load from this Suite's database finished. */
    issuedContactAddresses?: Record<
        SuiteSyncIssuedContactAddress['id'],
        SuiteSyncIssuedContactAddress
    >;
};

export type SuiteSyncDataState = {
    wallets: Record<WalletDescriptor, WalletData>;
};

export const initialSuiteSyncDataState: SuiteSyncDataState = {
    wallets: {},
};

const ensureWallet = (
    state: SuiteSyncDataState,
    walletDescriptor: WalletDescriptor,
): WalletData => {
    if (!state.wallets[walletDescriptor]) {
        state.wallets[walletDescriptor] = {
            wallet: {
                walletDescriptor,
                label: null,
            },
            accounts: {},
            addresses: {},
            outputs: {},
            contacts: {},
            contactAddresses: {},
        };
    }

    return state.wallets[walletDescriptor];
};

const suiteSyncDataSlice = createSlice({
    name: 'suiteSyncData',
    initialState: initialSuiteSyncDataState,
    reducers: {
        upsertManyWallets: (
            state: SuiteSyncDataState,
            action: PayloadAction<SuiteSyncWallet[]>,
        ) => {
            action.payload.forEach(wallet => {
                const existing = state.wallets[wallet.walletDescriptor];

                state.wallets[wallet.walletDescriptor] = {
                    wallet,
                    accounts: existing?.accounts ?? {},
                    addresses: existing?.addresses ?? {},
                    outputs: existing?.outputs ?? {},
                    contacts: existing?.contacts ?? {},
                    contactAddresses: existing?.contactAddresses ?? {},
                    issuedContactAddresses: existing?.issuedContactAddresses,
                };
            });
        },

        upsertManyAccounts: (
            state: SuiteSyncDataState,
            action: PayloadAction<{
                walletDescriptor: WalletDescriptor;
                accounts: SuiteSyncAccount[];
            }>,
        ) => {
            const wallet = ensureWallet(state, action.payload.walletDescriptor);

            action.payload.accounts.forEach(account => {
                wallet.accounts[account.id] = account;
            });
        },

        upsertManyAddresses: (
            state: SuiteSyncDataState,
            action: PayloadAction<{
                walletDescriptor: WalletDescriptor;
                addresses: SuiteSyncAddress[];
            }>,
        ) => {
            const wallet = ensureWallet(state, action.payload.walletDescriptor);

            action.payload.addresses.forEach(address => {
                wallet.addresses[address.address] = address;
            });
        },

        upsertManyOutputs: (
            state: SuiteSyncDataState,
            action: PayloadAction<{
                walletDescriptor: WalletDescriptor;
                outputs: SuiteSyncOutput[];
            }>,
        ) => {
            const wallet = ensureWallet(state, action.payload.walletDescriptor);

            action.payload.outputs.forEach(output => {
                wallet.outputs[output.id] = output;
            });
        },

        upsertManyContacts: (
            state: SuiteSyncDataState,
            action: PayloadAction<{
                walletDescriptor: WalletDescriptor;
                contacts: SuiteSyncContact[];
            }>,
        ) => {
            const wallet = ensureWallet(state, action.payload.walletDescriptor);

            action.payload.contacts.forEach(contact => {
                wallet.contacts[contact.id] = contact;
            });
        },

        upsertManyContactAddresses: (
            state: SuiteSyncDataState,
            action: PayloadAction<{
                walletDescriptor: WalletDescriptor;
                contactAddresses: SuiteSyncContactAddress[];
            }>,
        ) => {
            const wallet = ensureWallet(state, action.payload.walletDescriptor);

            action.payload.contactAddresses.forEach(contactAddress => {
                wallet.contactAddresses[contactAddress.id] = contactAddress;
            });
        },

        upsertManyIssuedContactAddresses: (
            state: SuiteSyncDataState,
            action: PayloadAction<{
                walletDescriptor: WalletDescriptor;
                issuedContactAddresses: SuiteSyncIssuedContactAddress[];
            }>,
        ) => {
            const wallet = ensureWallet(state, action.payload.walletDescriptor);
            // The table's first load arrives even when empty, and marks the table loaded.
            const issuedContactAddresses = (wallet.issuedContactAddresses ??= {});

            action.payload.issuedContactAddresses.forEach(issuedContactAddress => {
                issuedContactAddresses[issuedContactAddress.id] = issuedContactAddress;
            });
        },

        clearDataForWallet: (
            state: SuiteSyncDataState,
            action: PayloadAction<WalletDescriptor>,
        ) => {
            delete state.wallets[action.payload];
        },

        clearAll: () => initialSuiteSyncDataState,
    },
});

export const suiteSyncDataActions = suiteSyncDataSlice.actions;
export const {
    upsertManyWallets,
    upsertManyAccounts,
    upsertManyAddresses,
    upsertManyOutputs,
    upsertManyContacts,
    upsertManyContactAddresses,
    upsertManyIssuedContactAddresses,
    clearDataForWallet,
    clearAll,
} = suiteSyncDataActions;

export const suiteSyncDataReducer = suiteSyncDataSlice.reducer;

export type SuiteSyncDataRootState = { suiteSyncData: SuiteSyncDataState };
