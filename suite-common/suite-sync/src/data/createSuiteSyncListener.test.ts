import { type Dispatch } from '@reduxjs/toolkit';

import {
    type SuiteSyncContact,
    type SuiteSyncContactAddress,
    createSuiteSyncContactAddressId,
    createSuiteSyncContactId,
} from '@suite-common/suite-sync-storage';
import { type StaticSessionId, asWalletDescriptor } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type SuiteSyncListenerDeps, createSuiteSyncListener } from './createSuiteSyncListener';
import {
    type SuiteSyncDataState,
    initialSuiteSyncDataState,
    suiteSyncDataReducer,
} from './suiteSyncDataReducer';

const EJECTED_WALLET_DESCRIPTOR = asWalletDescriptor('ejectedWallet');
const REMAINING_WALLET_DESCRIPTOR = asWalletDescriptor('remainingWallet');
const DEVICE_STATIC_SESSION_ID: StaticSessionId = 'ejectedWallet@deviceId:0';

const createListenerWithState = () => {
    let state: SuiteSyncDataState = initialSuiteSyncDataState;
    const dispatch: Dispatch = action => {
        state = suiteSyncDataReducer(state, action);

        return action;
    };
    const deps: SuiteSyncListenerDeps = { dispatch };

    return { listener: createSuiteSyncListener(deps), getSuiteSyncDataState: () => state };
};

describe(createSuiteSyncListener.name, () => {
    // Recurring bug: https://github.com/trezor/trezor-suite/issues/25438
    it('clears only the unsubscribed wallet and keeps the labels of the other wallets', () => {
        const { listener, getSuiteSyncDataState } = createListenerWithState();
        listener.onEntityChange.wallets(DEVICE_STATIC_SESSION_ID, [
            { walletDescriptor: EJECTED_WALLET_DESCRIPTOR, label: 'Ejected wallet' },
            { walletDescriptor: REMAINING_WALLET_DESCRIPTOR, label: 'Remaining wallet' },
        ]);

        listener.onUnsubscribe({ walletDescriptor: EJECTED_WALLET_DESCRIPTOR });

        expect(getSuiteSyncDataState().wallets).toEqual({
            [REMAINING_WALLET_DESCRIPTOR]: {
                wallet: {
                    walletDescriptor: REMAINING_WALLET_DESCRIPTOR,
                    label: 'Remaining wallet',
                },
                accounts: {},
                addresses: {},
                outputs: {},
                contacts: {},
                contactAddresses: {},
            },
        });
    });

    it('mirrors contacts and keeps their addresses when a contact is removed, and drops the signature of a removed address', () => {
        const { listener, getSuiteSyncDataState } = createListenerWithState();
        const contact: SuiteSyncContact = {
            id: createSuiteSyncContactId('contact1bob'),
            contactId: 'contact1bob',
            name: 'Bob',
            mac: 'aa',
            authorizationKind: 'mac-v1',
        };
        const removedContact: SuiteSyncContact = {
            ...contact,
            name: null,
            mac: null,
            authorizationKind: null,
        };
        const contactAddressKey = {
            contactId: contact.contactId,
            networkSymbol: asNetworkSymbol('test'),
            address: 'address',
        };
        const contactAddress: SuiteSyncContactAddress = {
            id: createSuiteSyncContactAddressId(contactAddressKey),
            ...contactAddressKey,
            slip44: 1,
            signature: 'cc',
            isPaid: true,
        };

        listener.onEntityChange.contacts(DEVICE_STATIC_SESSION_ID, [contact]);
        listener.onEntityChange.contactAddresses(DEVICE_STATIC_SESSION_ID, [contactAddress]);
        // A label change replaces the wallet's entry and must carry the rest over.
        listener.onEntityChange.wallets(DEVICE_STATIC_SESSION_ID, [
            { walletDescriptor: EJECTED_WALLET_DESCRIPTOR, label: 'Wallet' },
        ]);

        const getWallet = () => getSuiteSyncDataState().wallets[EJECTED_WALLET_DESCRIPTOR];
        expect(getWallet()?.contacts).toEqual({ [contact.id]: contact });

        listener.onEntityChange.contacts(DEVICE_STATIC_SESSION_ID, [removedContact]);

        expect(getWallet()?.contacts).toEqual({ [contact.id]: removedContact });
        expect(getWallet()?.contactAddresses).toEqual({ [contactAddress.id]: contactAddress });

        const removedContactAddress: SuiteSyncContactAddress = {
            ...contactAddress,
            signature: null,
        };
        listener.onEntityChange.contactAddresses(DEVICE_STATIC_SESSION_ID, [removedContactAddress]);

        expect(getWallet()?.contactAddresses).toEqual({
            [contactAddress.id]: removedContactAddress,
        });
    });
});
