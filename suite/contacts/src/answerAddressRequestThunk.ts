import {
    type AttestContactAddressThunkState,
    type ContactAddressShare,
    type ContactsError,
    type ContactsMessagingServiceDeps,
    type ContactsRootState,
    type ContactsStorageDeps,
    attestContactAddressThunk,
    ensureContactsStorage,
    fetchContactHotKeyThunk,
    getContactsDevice,
    getContactsSlip44,
    getIssuedAddressShare,
    getOutstandingIssuedAddresses,
    isAddressRequestAnswered,
    isContactAddressRequestPending,
    isSelectedContactsDevice,
    markIssuedContactAddressSentThunk,
    recordIssuedContactAddressThunk,
    runContactAddressIssuance,
    selectContactAddressRequests,
    selectContactsIdentityContactId,
    sendContactAddressThunk,
    settleContactAddressRequest,
} from '@suite-common/contacts';
import { type DeviceRootState, selectIsDeviceRemembered } from '@suite-common/device';
import {
    selectIsSuiteSyncIssuedContactAddressesLoaded,
    selectSuiteSyncContacts,
    selectSuiteSyncIssuedContactAddresses,
} from '@suite-common/suite-sync';
import {
    type AccountsRootState,
    type DiscoveryRootState,
    selectAccountByKey,
    selectHasRunningDiscovery,
    selectPendingAccountAddresses,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import {
    type GetFreshContactAddressesState,
    getFreshContactAddresses,
} from './getFreshContactAddresses';

type GetAnswerAccountParams = {
    state: AccountsRootState & DeviceRootState & DiscoveryRootState;
    accountKey: AccountKey;
    staticSessionId: StaticSessionId;
    slip44: number;
};

// Discovery must be idle and the account loaded, or its used addresses are not known yet.
const getAnswerAccount = ({
    state,
    accountKey,
    staticSessionId,
    slip44,
}: GetAnswerAccountParams): Result<Account, ContactsError> => {
    const account = selectAccountByKey(state, accountKey);

    if (
        !account ||
        getContactsSlip44(account) !== slip44 ||
        account.deviceState !== staticSessionId
    ) {
        return err({ type: 'UnsupportedAccount' });
    }

    if (account.addresses === undefined || selectHasRunningDiscovery(state)) {
        return err({ type: 'AccountNotReady' });
    }

    return ok(account);
};

type AnswerAddressRequestThunkParams = {
    /** The requester's contact ID. */
    contactId: string;
    /** The SLIP-44 coin type the request names. */
    slip44: number;
    accountKey: AccountKey;
};

export type AnswerAddressRequestThunkState = GetFreshContactAddressesState &
    AttestContactAddressThunkState &
    ContactsRootState &
    DiscoveryRootState &
    DeviceRootState;

export type AnswerAddressRequestThunkDeps = ContactsMessagingServiceDeps & ContactsStorageDeps;

/**
 * Answers a contact's request with one address of the account. While the address Suite gave them
 * before is unused, that one goes out again from its row, so a contact who keeps asking gets no
 * more addresses. Otherwise the Trezor silently attests a new one, which gets its row in the
 * wallet's Suite Sync before it goes out, so no Suite of the wallet ever gives it to anyone else.
 */
export const answerAddressRequestThunk = createThunk<
    Result<void, ContactsError>,
    AnswerAddressRequestThunkParams,
    { state: AnswerAddressRequestThunkState; extra: AnswerAddressRequestThunkDeps }
>(
    '@suite/contacts/answerAddressRequestThunk',
    ({ contactId, slip44, accountKey }, { dispatch, getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;
        const { walletDescriptor } = parseStaticSessionId(staticSessionId);

        // One answer of the wallet at a time: each picks a fresh address from what the one before
        // left.
        return runContactAddressIssuance(async (): Promise<Result<void, ContactsError>> => {
            if (!isSelectedContactsDevice(getState(), contactsDevice.payload)) {
                return err({ type: 'WalletChanged' });
            }

            const request = selectContactAddressRequests(getState(), staticSessionId).find(
                candidate => candidate.contactId === contactId && candidate.slip44 === slip44,
            );

            // An earlier run may have settled the request while this one waited.
            if (!request || !isContactAddressRequestPending(request)) {
                return ok();
            }

            const { requestedAt } = request;

            // The user may have removed the contact while the answer waited.
            if (
                !selectSuiteSyncContacts(getState(), walletDescriptor).some(
                    contact => contact.contactId === contactId,
                )
            ) {
                return err({ type: 'UnknownContact' });
            }

            // Touched addresses persist only for a remembered wallet, and they reserve the new
            // address from its attestation until its row is written.
            if (!selectIsDeviceRemembered(getState())) {
                return err({ type: 'WalletNotRemembered' });
            }

            // The stored signatures are checked against it; the inbox start reads it.
            const identityContactId = selectContactsIdentityContactId(getState(), staticSessionId);

            if (identityContactId === undefined) {
                return err({ type: 'MessagingUnavailable' });
            }

            const storage = await ensureContactsStorage(extra, staticSessionId);

            if (!storage.success) {
                return storage;
            }

            // Before anything is issued, so no address goes to someone who cannot be reached.
            const recipientHotPubkey = await dispatch(
                fetchContactHotKeyThunk({ contactId }),
            ).unwrap();

            if (!recipientHotPubkey.success) {
                return recipientHotPubkey;
            }

            // Read after the relays answered: a payment may have used an address meanwhile.
            const account = getAnswerAccount({
                state: getState(),
                accountKey,
                staticSessionId,
                slip44,
            });

            if (!account.success) {
                return account;
            }

            // Before the first load, or after Suite Sync was turned off meanwhile, the requester's
            // address would look missing and be issued again.
            if (!selectIsSuiteSyncIssuedContactAddressesLoaded(getState(), walletDescriptor)) {
                return err({ type: 'AccountNotReady' });
            }

            const issuedAddresses = selectSuiteSyncIssuedContactAddresses(
                getState(),
                walletDescriptor,
            );

            // A request replayed after a restart.
            if (isAddressRequestAnswered({ issuedAddresses, contactId, slip44, requestedAt })) {
                dispatch(
                    settleContactAddressRequest({
                        staticSessionId,
                        contactId,
                        slip44,
                        requestedAt,
                    }),
                );

                return ok();
            }

            // A row damaged in sync does not count; the contact gets a new address instead.
            const outstanding = getOutstandingIssuedAddresses({
                issuedAddresses,
                contactId,
                account: account.payload,
                pendingAddresses: selectPendingAccountAddresses(getState(), account.payload.key),
            })
                .map(row => getIssuedAddressShare({ row, identityContactId }))
                .find(share => share !== undefined);

            let share: ContactAddressShare;

            if (outstanding) {
                share = outstanding;
            } else {
                const [fresh] = getFreshContactAddresses(getState(), account.payload, 1);

                if (!fresh) {
                    return err({ type: 'NoFreshAddress' });
                }

                const attested = await dispatch(
                    attestContactAddressThunk({ accountKey, address: fresh }),
                ).unwrap();

                if (!attested.success) {
                    return attested;
                }

                // The attested address stays touched, so this Suite never offers it again.
                if (!isSelectedContactsDevice(getState(), contactsDevice.payload)) {
                    return err({ type: 'WalletChanged' });
                }

                // An address that went out without a row could later go to another contact.
                const recorded = await dispatch(
                    recordIssuedContactAddressThunk({
                        contactId,
                        accountKey,
                        path: fresh.path,
                        share: attested.payload,
                    }),
                ).unwrap();

                if (!recorded.success) {
                    return recorded;
                }

                share = attested.payload;
            }

            // The send goes through the selected wallet's inbox, which must be this wallet's. The
            // row stays, so the address goes out with the next answer.
            if (!isSelectedContactsDevice(getState(), contactsDevice.payload)) {
                return err({ type: 'WalletChanged' });
            }

            const sent = await dispatch(
                sendContactAddressThunk({
                    contactId,
                    slip44,
                    requestedAt,
                    recipientHotPubkey: recipientHotPubkey.payload,
                    share,
                }),
            ).unwrap();

            if (!sent.success) {
                return sent;
            }

            // Ignored if it fails: the address then goes out once more with the next answer.
            await dispatch(
                markIssuedContactAddressSentThunk({ accountKey, address: share.address }),
            );

            return ok();
        }, staticSessionId);
    },
);
