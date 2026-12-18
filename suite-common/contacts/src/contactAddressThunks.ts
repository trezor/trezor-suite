import {
    type DeviceRootState,
    selectIsDeviceRemembered,
    selectSelectedDevice,
} from '@suite-common/device';
import {
    type ReceiveRootState,
    receiveActions,
    selectCurrentFreshAddress,
    selectTouchedAddresses,
} from '@suite-common/receive';
import {
    type SuiteSyncDataRootState,
    selectIsSuiteSyncIssuedContactAddressesLoaded,
    selectSuiteSyncIssuedContactAddresses,
    suiteSyncDataActions,
} from '@suite-common/suite-sync';
import {
    type SuiteSyncIssuedContactAddress,
    createSuiteSyncIssuedContactAddressId,
} from '@suite-common/suite-sync-storage';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey, type ReceiveInfo } from '@suite-common/wallet-types';
import TrezorConnect from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { parseStaticSessionId } from '@trezor/device-utils';
import { type ContactOutputAttestation } from '@trezor/network-module-suite-common-types';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { type ContactAddressShare, verifyContactAttestation } from './contactAttestation';
import { encodeContactId } from './contactId';
import {
    type ContactPaymentsRootState,
    selectAccountContactAddresses,
    selectAccountContacts,
} from './contactPaymentSelectors';
import { getContactOutputs, getContactsSlip44 } from './contactPayments';
import {
    type ContactPaymentError,
    type ContactsError,
    getContactsErrorFromConnect,
} from './contactsErrors';
import { type ContactsRootState, selectContactsIdentityContactId } from './contactsSlice';
import {
    CONTACTS_ACTION_PREFIX,
    type ContactsStorageDeps,
    ensureContactsStorage,
    findContact,
    getConnectDevice,
    getContactsDevice,
    getNowSeconds,
    isContactsExperimentalFeaturesOn,
    storeContactAddress,
} from './contactsThunkHelpers';

type AddContactAddressThunkParams = {
    /** As a message brought it, with a valid attestation by the contact's identity. */
    share: ContactAddressShare;
};

type AddContactAddressThunkState = DeviceRootState & SuiteSyncDataRootState;

type AddContactAddressThunkDeps = ContactsStorageDeps;

/** Keeps an address the contact's Trezor attested, for the wallet to pay the contact by name. */
export const addContactAddressThunk = createThunk<
    Result<void, ContactsError>,
    AddContactAddressThunkParams,
    { state: AddContactAddressThunkState; extra: AddContactAddressThunkDeps }
>(`${CONTACTS_ACTION_PREFIX}/addContactAddressThunk`, async ({ share }, { getState, extra }) => {
    const contactsDevice = getContactsDevice(getState());

    if (!contactsDevice.success) {
        return contactsDevice;
    }

    const { staticSessionId } = contactsDevice.payload;

    if (!findContact(getState(), staticSessionId, share.contactId)) {
        return err({ type: 'UnknownContact' });
    }

    const storage = await ensureContactsStorage(extra, staticSessionId);

    return storage.success ? storeContactAddress(storage.payload, share) : storage;
});

// What the Receive tab keeps from offering again: the addresses it handed out and the one it shows.
const getReceiveReservedAddresses = (state: ReceiveRootState, accountKey: AccountKey) => {
    const currentFreshAddress = selectCurrentFreshAddress(state, accountKey);
    const reserved = selectTouchedAddresses(state, accountKey).map(({ address }) => address);

    return new Set(currentFreshAddress ? [...reserved, currentFreshAddress.address] : reserved);
};

type AttestContactAddressThunkParams = {
    accountKey: AccountKey;
    address: ReceiveInfo;
};

export type AttestContactAddressThunkState = DeviceRootState &
    AccountsRootState &
    ContactsRootState &
    ReceiveRootState;

/**
 * Has the Trezor attest a receive address with the wallet's contact identity, silently: nothing
 * is shown, so nothing asks the user. Once attested, the address counts as handed out, so it is
 * not offered again.
 */
export const attestContactAddressThunk = createThunk<
    Result<ContactAddressShare, ContactsError>,
    AttestContactAddressThunkParams,
    { state: AttestContactAddressThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/attestContactAddressThunk`,
    async ({ accountKey, address: { path, address } }, { dispatch, getState }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;

        // Suite keeps the addresses it handed out only for a remembered wallet.
        if (!selectIsDeviceRemembered(getState())) {
            return err({ type: 'WalletNotRemembered' });
        }

        const account = selectAccountByKey(getState(), accountKey);
        const slip44 = account ? getContactsSlip44(account) : undefined;

        if (!account || slip44 === undefined || account.deviceState !== staticSessionId) {
            return err({ type: 'UnsupportedAccount' });
        }

        const response = await TrezorConnect.getAddress({
            device: getConnectDevice(contactsDevice.payload),
            path,
            coin: asCoinSymbol(account.symbol),
            unlockPath: account.unlockPath,
            showOnTrezor: false,
            contactAttestation: true,
        });

        if (!response.success) {
            return err(getContactsErrorFromConnect(response.error));
        }

        // Connect compares the address only when the Trezor shows it.
        if (response.payload.address !== address) {
            return err({ type: 'DeviceFailed', message: 'The Trezor returned another address' });
        }

        const { contact } = response.payload;

        // Older firmware attests only what it shows, and none attests beyond its index limit.
        if (contact === undefined) {
            return err({ type: 'NotAttested' });
        }

        const { pubkey, signature } = contact;
        const attestation = { pubkey, slip44, address, signature };
        const contactId = encodeContactId(pubkey);

        if (!contactId.success || !verifyContactAttestation(attestation)) {
            return err({ type: 'NotAttested' });
        }

        const identityContactId = selectContactsIdentityContactId(getState(), staticSessionId);

        // Stored signatures go out again only if the wallet's identity made them.
        if (identityContactId !== undefined && identityContactId !== contactId.payload) {
            return err({ type: 'DeviceFailed', message: 'The Trezor signed for another identity' });
        }

        // The Receive tab may have offered it while the Trezor attested it ("Reveal next" or
        // opening the tab), so a payer may get it too.
        if (getReceiveReservedAddresses(getState(), accountKey).has(address)) {
            return err({ type: 'AccountNotReady' });
        }

        dispatch(receiveActions.touchAddress({ accountKey, path, address }));

        return ok({ ...attestation, contactId: contactId.payload });
    },
);

type RecordIssuedContactAddressThunkParams = {
    /** The requester the address goes to. */
    contactId: string;
    accountKey: AccountKey;
    path: string;
    share: ContactAddressShare;
};

type RecordIssuedContactAddressThunkState = SuiteSyncDataRootState & AccountsRootState;

type RecordIssuedContactAddressThunkDeps = ContactsStorageDeps;

/**
 * Keeps in the wallet's Suite Sync which contact an address goes to, before it goes out: no Suite
 * of the wallet gives an address with a row to anyone else.
 */
export const recordIssuedContactAddressThunk = createThunk<
    Result<void, ContactsError>,
    RecordIssuedContactAddressThunkParams,
    { state: RecordIssuedContactAddressThunkState; extra: RecordIssuedContactAddressThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/recordIssuedContactAddressThunk`,
    async ({ contactId, accountKey, path, share }, { dispatch, getState, extra }) => {
        const account = selectAccountByKey(getState(), accountKey);

        if (!account) {
            return err({ type: 'UnsupportedAccount' });
        }

        const storage = await ensureContactsStorage(extra, account.deviceState);

        if (!storage.success) {
            return storage;
        }

        const networkSymbol = account.symbol;
        const row: SuiteSyncIssuedContactAddress = {
            id: createSuiteSyncIssuedContactAddressId({ address: share.address, networkSymbol }),
            contactId,
            networkSymbol,
            slip44: share.slip44,
            address: share.address,
            path,
            signature: share.signature,
            issuedAt: getNowSeconds(),
            sentAt: null,
        };
        const stored = storage.payload.data.issuedContactAddresses.update(row);

        if (!stored.success) {
            return err({ type: 'SuiteSyncFailed', error: stored.error });
        }

        const { walletDescriptor } = parseStaticSessionId(account.deviceState);

        // Evolu reports the row only a moment later, and the next answer in the queue must see
        // it. A row in a table that never loaded would pass for its first load, so Evolu's load
        // brings it instead.
        if (selectIsSuiteSyncIssuedContactAddressesLoaded(getState(), walletDescriptor)) {
            dispatch(
                suiteSyncDataActions.upsertManyIssuedContactAddresses({
                    walletDescriptor,
                    issuedContactAddresses: [row],
                }),
            );
        }

        return ok();
    },
);

type MarkIssuedContactAddressSentThunkParams = {
    accountKey: AccountKey;
    address: string;
};

type MarkIssuedContactAddressSentThunkState = SuiteSyncDataRootState & AccountsRootState;

type MarkIssuedContactAddressSentThunkDeps = ContactsStorageDeps;

/**
 * Notes that an answer carrying the address went out. A request older than that is answered, so
 * a replay after a restart sends nothing again.
 */
export const markIssuedContactAddressSentThunk = createThunk<
    Result<void, ContactsError>,
    MarkIssuedContactAddressSentThunkParams,
    {
        state: MarkIssuedContactAddressSentThunkState;
        extra: MarkIssuedContactAddressSentThunkDeps;
    }
>(
    `${CONTACTS_ACTION_PREFIX}/markIssuedContactAddressSentThunk`,
    async ({ accountKey, address }, { dispatch, getState, extra }) => {
        const account = selectAccountByKey(getState(), accountKey);

        if (!account) {
            return err({ type: 'UnsupportedAccount' });
        }

        const storage = await ensureContactsStorage(extra, account.deviceState);

        if (!storage.success) {
            return storage;
        }

        const networkSymbol = account.symbol;
        const sentAt = getNowSeconds();
        const stored = storage.payload.data.issuedContactAddresses.update({
            address,
            networkSymbol,
            sentAt,
        });

        if (!stored.success) {
            return err({ type: 'SuiteSyncFailed', error: stored.error });
        }

        const { walletDescriptor } = parseStaticSessionId(account.deviceState);
        const sentRows = selectSuiteSyncIssuedContactAddresses(getState(), walletDescriptor)
            .filter(row => row.networkSymbol === networkSymbol && row.address === address)
            .map(row => ({ ...row, sentAt }));

        if (sentRows.length > 0) {
            dispatch(
                suiteSyncDataActions.upsertManyIssuedContactAddresses({
                    walletDescriptor,
                    issuedContactAddresses: sentRows,
                }),
            );
        }

        return ok();
    },
);

type GetContactOutputsThunkParams = {
    accountKey: AccountKey;
    outputAddresses: string[];
};

export type GetContactOutputsThunkState = DeviceRootState & ContactPaymentsRootState;

/**
 * The contact attestations for a transaction's outputs, checked again right before signing: the
 * contact may have been removed since it was picked, e.g. from another Suite. A transaction that
 * pays a contact address is signed only if the Trezor can show the contact's name.
 */
export const getContactOutputsThunk = createThunk<
    Result<ContactOutputAttestation[], ContactPaymentError>,
    GetContactOutputsThunkParams,
    { state: GetContactOutputsThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/getContactOutputsThunk`,
    ({ accountKey, outputAddresses }, { getState }) => {
        const account = selectAccountByKey(getState(), accountKey);
        const slip44 = account ? getContactsSlip44(account) : undefined;

        if (!account || slip44 === undefined) {
            return ok([]);
        }

        const contactOutputs = getContactOutputs({
            outputAddresses,
            contacts: selectAccountContacts(getState(), accountKey),
            contactAddresses: selectAccountContactAddresses(getState(), accountKey),
            slip44,
        });

        if (!contactOutputs.success) {
            return err({ type: contactOutputs.error });
        }

        if (contactOutputs.payload.length === 0) {
            return contactOutputs;
        }

        const signingDevice = selectSelectedDevice(getState());

        // Only the wallet that authorized the names can check them while it signs.
        if (account.deviceState !== signingDevice?.state?.staticSessionId) {
            return err({ type: 'ContactNameNotShown' });
        }

        // The Trezor refuses an output with contact fields until its experimental features are on.
        if (!isContactsExperimentalFeaturesOn(signingDevice)) {
            return err({ type: 'ExperimentalFeaturesOff' });
        }

        return contactOutputs;
    },
);

type MarkContactAddressesSpentThunkParams = {
    accountKey: AccountKey;
    addresses: string[];
};

export type MarkContactAddressesSpentThunkState = ContactPaymentsRootState;

export type MarkContactAddressesSpentThunkDeps = ContactsStorageDeps;

/**
 * Marks paid contact addresses in Suite Sync, so no account of the wallet pays them again. The
 * account's own transactions already show the payment, but those of other accounts do not.
 */
export const markContactAddressesSpentThunk = createThunk<
    Result<void, ContactsError>,
    MarkContactAddressesSpentThunkParams,
    { state: MarkContactAddressesSpentThunkState; extra: MarkContactAddressesSpentThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/markContactAddressesSpentThunk`,
    async ({ accountKey, addresses }, { getState, extra }) => {
        const account = selectAccountByKey(getState(), accountKey);
        const slip44 = account ? getContactsSlip44(account) : undefined;

        if (!account || slip44 === undefined) {
            return ok();
        }

        const paidContactAddresses = selectAccountContactAddresses(getState(), accountKey).filter(
            contactAddress =>
                contactAddress.slip44 === slip44 &&
                !contactAddress.isSpent &&
                addresses.includes(contactAddress.address),
        );

        if (paidContactAddresses.length === 0) {
            return ok();
        }

        const storage = await ensureContactsStorage(extra, account.deviceState);

        if (!storage.success) {
            return storage;
        }

        for (const contactAddress of paidContactAddresses) {
            const stored = storage.payload.data.contactAddresses.update({
                ...contactAddress,
                isSpent: true,
            });

            if (!stored.success) {
                return err({ type: 'SuiteSyncFailed', error: stored.error });
            }
        }

        return ok();
    },
);
