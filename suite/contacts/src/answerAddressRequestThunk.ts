import {
    CONTACT_OUTSTANDING_ADDRESS_COUNT,
    type ContactAddressShare,
    type ContactsError,
    type ContactsMessagingServiceDeps,
    type ContactsRootState,
    type ContactsStorageDeps,
    attestContactAddressesThunk,
    ensureContactsStorage,
    fetchContactHotKeyThunk,
    getContactsDevice,
    getContactsSlip44,
    getIssuedAddressShare,
    getOutstandingIssuedAddresses,
    isAddressRequestAnswered,
    isContactAddressRequestPending,
    isSelectedContactsDevice,
    markIssuedContactAddressesSentThunk,
    recordIssuedContactAddressesThunk,
    runContactAddressIssuance,
    selectContactAddressRequests,
    selectContactsIdentityNpub,
    sendContactAddressesThunk,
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
import { type Account, type AccountKey, type ReceiveInfo } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { selectContactShareAccountKey } from './contactsSelectors';
import {
    type ShareContactAddressThunkState,
    getFreshContactAddresses,
} from './shareContactAddressThunk';

/** An address for the Trezor to attest: a new one, or an outstanding one whose row it signs again. */
type IssuanceCandidate = ReceiveInfo & {
    /** When an outstanding address was first issued; its row keeps it. */
    issuedAt?: number;
};

type GetAnswerAccountParams = {
    state: AccountsRootState & DeviceRootState & DiscoveryRootState;
    accountKey: AccountKey | undefined;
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
    /** The requester's npub. */
    npub: string;
    /** The SLIP-44 coin type the request names. */
    slip44: number;
    /** Picked as `selectContactShareAccountKey` picks it if not given. */
    accountKey?: AccountKey;
    /** The automatic answer sends nothing to a requester who already got their set. */
    isAutomatic: boolean;
};

export type AnswerAddressRequestResult = {
    /**
     * Every address the answer sent: outstanding ones first, then new ones. Empty if
     * `isAlreadyAnswered`.
     */
    addresses: string[];
    newCount: number;
    /**
     * How far the requester's set falls short of CONTACT_OUTSTANDING_ADDRESS_COUNT, for lack of
     * fresh addresses.
     */
    missingCount: number;
    /**
     * Automatic only: the requester already got this set after the request, or the request was
     * settled meanwhile. Nothing went out.
     */
    isAlreadyAnswered: boolean;
};

export type AnswerAddressRequestThunkState = ShareContactAddressThunkState &
    ContactsRootState &
    DiscoveryRootState &
    DeviceRootState;

export type AnswerAddressRequestThunkDeps = ContactsMessagingServiceDeps & ContactsStorageDeps;

/**
 * Answers a request so the requester holds CONTACT_OUTSTANDING_ADDRESS_COUNT unused addresses of
 * one account: those Suite issued to them before go out again from their rows, and the Trezor
 * silently attests only new ones. Each new address gets its row in the wallet's Suite Sync before
 * it goes out, so no Suite of the wallet ever gives it to anyone else. The automatic answer and the
 * "Send address" button both come here.
 */
export const answerAddressRequestThunk = createThunk<
    Result<AnswerAddressRequestResult, ContactsError>,
    AnswerAddressRequestThunkParams,
    { state: AnswerAddressRequestThunkState; extra: AnswerAddressRequestThunkDeps }
>(
    '@suite/contacts/answerAddressRequestThunk',
    ({ npub, slip44, accountKey, isAutomatic }, { dispatch, getState, extra }) => {
        const contactsDevice = getContactsDevice(getState());

        if (!contactsDevice.success) {
            return contactsDevice;
        }

        const { staticSessionId } = contactsDevice.payload;
        const { walletDescriptor } = parseStaticSessionId(staticSessionId);
        const alreadyAnswered: AnswerAddressRequestResult = {
            addresses: [],
            newCount: 0,
            missingCount: 0,
            isAlreadyAnswered: true,
        };

        // One answer of the wallet at a time: each picks fresh addresses from what the one before
        // left.
        return runContactAddressIssuance(
            async (): Promise<Result<AnswerAddressRequestResult, ContactsError>> => {
                if (!isSelectedContactsDevice(getState(), contactsDevice.payload)) {
                    return err({ type: 'WalletChanged' });
                }

                const request = selectContactAddressRequests(getState(), staticSessionId).find(
                    candidate => candidate.npub === npub && candidate.slip44 === slip44,
                );
                const requestedAt = request?.requestedAt;

                // The user's click answers anyway. A click or an earlier run may have settled the
                // request while this one waited.
                if (isAutomatic && (!request || !isContactAddressRequestPending(request))) {
                    return ok(alreadyAnswered);
                }

                // Only contacts get an automatic answer, and the user may have removed this one
                // while the answer waited. The error hands the request back to the user.
                if (
                    isAutomatic &&
                    !selectSuiteSyncContacts(getState(), walletDescriptor).some(
                        contact => contact.npub === npub,
                    )
                ) {
                    return err({ type: 'UnknownContact' });
                }

                // Touched addresses persist only for a remembered wallet, and they reserve the new
                // addresses from their attestation until their rows are written.
                if (!selectIsDeviceRemembered(getState())) {
                    return err({ type: 'WalletNotRemembered' });
                }

                const answerAccount = getAnswerAccount({
                    state: getState(),
                    accountKey:
                        accountKey ?? selectContactShareAccountKey(getState(), npub, slip44),
                    staticSessionId,
                    slip44,
                });

                if (!answerAccount.success) {
                    return answerAccount;
                }

                // The stored signatures are checked against it; the inbox start reads it.
                const identityNpub = selectContactsIdentityNpub(getState(), staticSessionId);

                if (identityNpub === undefined) {
                    return err({ type: 'MessagingUnavailable' });
                }

                const storage = await ensureContactsStorage(extra, staticSessionId);

                if (!storage.success) {
                    return storage;
                }

                // Before the first load, the requester's addresses would look missing and be issued
                // again.
                if (!selectIsSuiteSyncIssuedContactAddressesLoaded(getState(), walletDescriptor)) {
                    return err({ type: 'AccountNotReady' });
                }

                // Before anything is issued, so no address goes to someone who cannot be reached.
                const recipientHotPubkey = await dispatch(
                    fetchContactHotKeyThunk({ npub }),
                ).unwrap();

                if (!recipientHotPubkey.success) {
                    return recipientHotPubkey;
                }

                // Again, as a payment may have used an address while Suite waited for the relays.
                const account = getAnswerAccount({
                    state: getState(),
                    accountKey: answerAccount.payload.key,
                    staticSessionId,
                    slip44,
                });

                if (!account.success) {
                    return account;
                }

                // Turning Suite Sync off meanwhile clears the rows, and the requester's addresses
                // would look missing.
                if (!selectIsSuiteSyncIssuedContactAddressesLoaded(getState(), walletDescriptor)) {
                    return err({ type: 'AccountNotReady' });
                }

                const outstanding = getOutstandingIssuedAddresses({
                    issuedAddresses: selectSuiteSyncIssuedContactAddresses(
                        getState(),
                        walletDescriptor,
                    ),
                    npub,
                    account: account.payload,
                    pendingAddresses: selectPendingAccountAddresses(
                        getState(),
                        account.payload.key,
                    ),
                });
                const resend: ContactAddressShare[] = [];
                const reattest: IssuanceCandidate[] = [];

                for (const row of outstanding) {
                    const share = getIssuedAddressShare({ row, identityNpub });

                    if (share) {
                        resend.push(share);
                    } else {
                        reattest.push({
                            path: row.path,
                            address: row.address,
                            issuedAt: row.issuedAt,
                        });
                    }
                }

                const fresh = getFreshContactAddresses(
                    getState(),
                    account.payload,
                    Math.max(0, CONTACT_OUTSTANDING_ADDRESS_COUNT - outstanding.length),
                );

                // A request replayed after a restart: the requester got the whole set after asking.
                if (
                    isAutomatic &&
                    requestedAt !== undefined &&
                    reattest.length === 0 &&
                    isAddressRequestAnswered({
                        outstanding,
                        canIssue: fresh.length > 0,
                        requestedAt,
                    })
                ) {
                    dispatch(
                        settleContactAddressRequest({ staticSessionId, npub, slip44, requestedAt }),
                    );

                    return ok(alreadyAnswered);
                }

                if (outstanding.length + fresh.length === 0) {
                    return err({ type: 'NoFreshAddress' });
                }

                // Outstanding rows come first; only a row damaged in sync is ever attested again.
                const toAttest: IssuanceCandidate[] = [...reattest, ...fresh];
                const attested =
                    toAttest.length > 0
                        ? await dispatch(
                              attestContactAddressesThunk({
                                  accountKey: account.payload.key,
                                  addresses: toAttest,
                              }),
                          ).unwrap()
                        : ok<ContactAddressShare[]>([]);

                if (!attested.success) {
                    return attested;
                }

                // The attested addresses stay touched, so this Suite never offers them again.
                if (!isSelectedContactsDevice(getState(), contactsDevice.payload)) {
                    return err({ type: 'WalletChanged' });
                }

                const issued = toAttest.flatMap(({ path, issuedAt }, index) => {
                    const share = attested.payload[index];

                    return share ? [{ path, share, issuedAt }] : [];
                });

                if (issued.length > 0) {
                    // An address that went out without a row could later go to another contact.
                    const recorded = await dispatch(
                        recordIssuedContactAddressesThunk({
                            npub,
                            accountKey: account.payload.key,
                            issued,
                        }),
                    ).unwrap();

                    if (!recorded.success) {
                        return recorded;
                    }
                }

                // The send goes through the selected wallet's inbox, which must be this wallet's.
                // The rows stay, so the addresses go out with the next answer.
                if (!isSelectedContactsDevice(getState(), contactsDevice.payload)) {
                    return err({ type: 'WalletChanged' });
                }

                const shares = [...resend, ...attested.payload];
                const sent = await dispatch(
                    sendContactAddressesThunk({
                        npub,
                        slip44,
                        requestedAt,
                        recipientHotPubkey: recipientHotPubkey.payload,
                        shares,
                    }),
                ).unwrap();

                if (!sent.success) {
                    return sent;
                }

                const addresses = shares.map(share => share.address);

                // Ignored if it fails: the set then goes out once more with the next answer.
                await dispatch(
                    markIssuedContactAddressesSentThunk({
                        accountKey: account.payload.key,
                        addresses,
                    }),
                );

                return ok({
                    addresses,
                    newCount: fresh.length,
                    missingCount: Math.max(0, CONTACT_OUTSTANDING_ADDRESS_COUNT - shares.length),
                    isAlreadyAnswered: false,
                });
            },
            staticSessionId,
        );
    },
);
