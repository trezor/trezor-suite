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
import {
    type AccountsRootState,
    type ContactOutputAttestation,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { type AccountKey, type ReceiveInfo } from '@suite-common/wallet-types';
import TrezorConnect from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import { parseStaticSessionId } from '@trezor/device-utils';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { type ContactAddressShare, parseContactAddressShare } from './contactAddressShare';
import { verifyContactAttestation } from './contactAttestation';
import {
    type ContactPaymentsRootState,
    selectAccountContactAddresses,
    selectAccountContacts,
    selectAccountPaidAddresses,
} from './contactPaymentSelectors';
import { CONTACTS_SLIP44S, getContactOutputs, getContactsSlip44 } from './contactPayments';
import { type ContactsError, getContactsErrorFromConnect } from './contactsErrors';
import { type ContactsRootState, selectContactsIdentityNpub } from './contactsSlice';
import {
    CONTACTS_ACTION_PREFIX,
    type ContactsStorageDeps,
    ensureContactsStorage,
    findContact,
    getConnectDevice,
    getContactsDevice,
    getNowSeconds,
} from './contactsThunkHelpers';
import { encodeNpub } from './npub';

type AddContactAddressThunkParams = {
    npub: string;
    /** The contact's address share, as pasted. */
    text: string;
};

type AddContactAddressThunkState = DeviceRootState & SuiteSyncDataRootState;

type AddContactAddressThunkDeps = ContactsStorageDeps;

/** Keeps an address the contact's Trezor attested, for the wallet to pay the contact by name. */
export const addContactAddressThunk = createThunk<
    Result<ContactAddressShare, ContactsError>,
    AddContactAddressThunkParams,
    { state: AddContactAddressThunkState; extra: AddContactAddressThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/addContactAddressThunk`,
    async ({ npub, text }, { getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;

        if (!findContact(getState(), staticSessionId, npub)) {
            return err({ type: 'UnknownContact' });
        }

        const share = parseContactAddressShare(text);

        if (!share.success) {
            return err({ type: 'InvalidAddressShare', reason: share.error });
        }

        if (share.payload.npub !== npub) {
            return err({ type: 'OtherContactAddress' });
        }

        const { slip44, address, signature } = share.payload;

        if (!CONTACTS_SLIP44S.includes(slip44)) {
            return err({ type: 'InvalidAddressShare', reason: 'UnsupportedNetwork' });
        }

        const storage = await ensureContactsStorage(extra, staticSessionId);

        if (!storage.success) {
            return storage;
        }

        // No paid flag: this Suite may not see yet that the address was paid, and the table never
        // turns a paid address back into an unpaid one.
        const stored = storage.payload.data.contactAddresses.update({
            npub,
            slip44,
            address,
            signature,
        });

        if (!stored.success) {
            return err({ type: 'SuiteSyncFailed', error: stored.error });
        }

        return share;
    },
);

// What the Receive tab keeps from offering again: the addresses it handed out and the one it shows.
const getReceiveReservedAddresses = (state: ReceiveRootState, accountKey: AccountKey) => {
    const currentFreshAddress = selectCurrentFreshAddress(state, accountKey);
    const reserved = selectTouchedAddresses(state, accountKey).map(({ address }) => address);

    return new Set(currentFreshAddress ? [...reserved, currentFreshAddress.address] : reserved);
};

type AttestContactAddressesThunkParams = {
    accountKey: AccountKey;
    addresses: ReceiveInfo[];
};

export type AttestContactAddressesThunkState = DeviceRootState &
    AccountsRootState &
    ContactsRootState &
    ReceiveRootState;

/**
 * Has the Trezor attest receive addresses with the wallet's contact identity, silently: nothing
 * is shown, so nothing asks the user. All or nothing: once every address is attested, they count
 * as handed out, so they are not offered again.
 */
export const attestContactAddressesThunk = createThunk<
    Result<ContactAddressShare[], ContactsError>,
    AttestContactAddressesThunkParams,
    { state: AttestContactAddressesThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/attestContactAddressesThunk`,
    async ({ accountKey, addresses }, { dispatch, getState }) => {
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

        const reservedBefore = getReceiveReservedAddresses(getState(), accountKey);
        const shares: ContactAddressShare[] = [];

        // One call per address, never a bundle: a running discovery takes the progress events of
        // any bundle for its own.
        for (const { path, address } of addresses) {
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
                return err({
                    type: 'DeviceFailed',
                    message: 'The Trezor returned another address',
                });
            }

            const { contactPubkey, contactSignature } = response.payload;

            // Older firmware attests only what it shows, and none attests beyond its index limit.
            if (contactPubkey === undefined || contactSignature === undefined) {
                return err({ type: 'NotAttested' });
            }

            const attestation = {
                pubkey: contactPubkey,
                slip44,
                address,
                signature: contactSignature,
            };
            const npub = encodeNpub(contactPubkey);

            if (!npub.success || !verifyContactAttestation(attestation)) {
                return err({ type: 'NotAttested' });
            }

            const identityNpub = selectContactsIdentityNpub(getState(), staticSessionId);

            // Stored signatures go out again only if the wallet's identity made them.
            if (identityNpub !== undefined && identityNpub !== npub.payload) {
                return err({
                    type: 'DeviceFailed',
                    message: 'The Trezor signed for another identity',
                });
            }

            shares.push({ ...attestation, npub: npub.payload });
        }

        const reserved = getReceiveReservedAddresses(getState(), accountKey);

        // The Receive tab may have offered one of them while the Trezor attested it ("Reveal next"
        // or opening the tab), so a payer may get it too.
        if (
            addresses.some(({ address }) => reserved.has(address) && !reservedBefore.has(address))
        ) {
            return err({ type: 'AccountNotReady' });
        }

        addresses.forEach(({ path, address }) =>
            dispatch(receiveActions.touchAddress({ accountKey, path, address })),
        );

        return ok(shares);
    },
);

/** A newly attested address, or one attested again, to keep as given to a contact. */
export type IssuedContactAddressDraft = {
    path: string;
    share: ContactAddressShare;
    /** When the address was first issued; a row attested again keeps it. Now if not given. */
    issuedAt?: number;
};

type RecordIssuedContactAddressesThunkParams = {
    /** The requester the addresses go to. */
    npub: string;
    accountKey: AccountKey;
    issued: IssuedContactAddressDraft[];
};

type RecordIssuedContactAddressesThunkState = SuiteSyncDataRootState & AccountsRootState;

type RecordIssuedContactAddressesThunkDeps = ContactsStorageDeps;

/**
 * Keeps in the wallet's Suite Sync which contact each address goes to, before it goes out: no
 * Suite of the wallet gives an address with a row to anyone else.
 */
export const recordIssuedContactAddressesThunk = createThunk<
    Result<SuiteSyncIssuedContactAddress[], ContactsError>,
    RecordIssuedContactAddressesThunkParams,
    { state: RecordIssuedContactAddressesThunkState; extra: RecordIssuedContactAddressesThunkDeps }
>(
    `${CONTACTS_ACTION_PREFIX}/recordIssuedContactAddressesThunk`,
    async ({ npub, accountKey, issued }, { dispatch, getState, extra }) => {
        const account = selectAccountByKey(getState(), accountKey);

        if (!account) {
            return err({ type: 'UnsupportedAccount' });
        }

        const storage = await ensureContactsStorage(extra, account.deviceState);

        if (!storage.success) {
            return storage;
        }

        const networkSymbol = account.symbol;
        const now = getNowSeconds();
        const rows = issued.map(({ path, share, issuedAt }): SuiteSyncIssuedContactAddress => ({
            id: createSuiteSyncIssuedContactAddressId({ address: share.address, networkSymbol }),
            npub,
            networkSymbol,
            slip44: share.slip44,
            address: share.address,
            path,
            signature: share.signature,
            issuedAt: issuedAt ?? now,
            sentAt: null,
        }));

        for (const row of rows) {
            const stored = storage.payload.data.issuedContactAddresses.update(row);

            if (!stored.success) {
                return err({ type: 'SuiteSyncFailed', error: stored.error });
            }
        }

        const { walletDescriptor } = parseStaticSessionId(account.deviceState);

        // Evolu reports the rows only a moment later, and the next answer in the queue must see
        // them. Rows in a table that never loaded would pass for its first load, so Evolu's load
        // brings them instead.
        if (selectIsSuiteSyncIssuedContactAddressesLoaded(getState(), walletDescriptor)) {
            dispatch(
                suiteSyncDataActions.upsertManyIssuedContactAddresses({
                    walletDescriptor,
                    issuedContactAddresses: rows,
                }),
            );
        }

        return ok(rows);
    },
);

type MarkIssuedContactAddressesSentThunkParams = {
    accountKey: AccountKey;
    addresses: string[];
};

type MarkIssuedContactAddressesSentThunkState = SuiteSyncDataRootState & AccountsRootState;

type MarkIssuedContactAddressesSentThunkDeps = ContactsStorageDeps;

/**
 * Notes that an answer carrying the addresses went out in full. A request older than that is
 * answered, so a replay after a restart sends nothing again.
 */
export const markIssuedContactAddressesSentThunk = createThunk<
    Result<void, ContactsError>,
    MarkIssuedContactAddressesSentThunkParams,
    {
        state: MarkIssuedContactAddressesSentThunkState;
        extra: MarkIssuedContactAddressesSentThunkDeps;
    }
>(
    `${CONTACTS_ACTION_PREFIX}/markIssuedContactAddressesSentThunk`,
    async ({ accountKey, addresses }, { dispatch, getState, extra }) => {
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

        for (const address of addresses) {
            const stored = storage.payload.data.issuedContactAddresses.update({
                address,
                networkSymbol,
                sentAt,
            });

            if (!stored.success) {
                return err({ type: 'SuiteSyncFailed', error: stored.error });
            }
        }

        const { walletDescriptor } = parseStaticSessionId(account.deviceState);
        const sentAddresses = new Set(addresses);
        const sentRows = selectSuiteSyncIssuedContactAddresses(getState(), walletDescriptor)
            .filter(row => row.networkSymbol === networkSymbol && sentAddresses.has(row.address))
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
 * wallet may have paid an address since it was picked, e.g. from another Suite.
 */
export const getContactOutputsThunk = createThunk<
    Result<ContactOutputAttestation[], ContactsError>,
    GetContactOutputsThunkParams,
    { state: GetContactOutputsThunkState }
>(
    `${CONTACTS_ACTION_PREFIX}/getContactOutputsThunk`,
    ({ accountKey, outputAddresses }, { getState }) => {
        const account = selectAccountByKey(getState(), accountKey);
        const slip44 = account ? getContactsSlip44(account) : undefined;
        const signingWallet = selectSelectedDevice(getState())?.state?.staticSessionId;

        // The Trezor looks the names up in the WARD of the wallet that signs.
        if (!account || slip44 === undefined || account.deviceState !== signingWallet) {
            return ok([]);
        }

        const contactOutputs = getContactOutputs({
            outputAddresses,
            contacts: selectAccountContacts(getState(), accountKey),
            contactAddresses: selectAccountContactAddresses(getState(), accountKey),
            slip44,
            paidAddresses: selectAccountPaidAddresses(getState(), accountKey),
        });

        return contactOutputs.success ? contactOutputs : err({ type: contactOutputs.error });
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
