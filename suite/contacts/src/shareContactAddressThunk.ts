import {
    type SelectLabeledUnusedAddressesState,
    selectLabeledUnusedAddresses,
} from '@suite/address';
import { getReceiveAddressesToAdd } from '@suite-common/address';
import {
    type AttestContactAddressesThunkState,
    type ContactAddressShare,
    type ContactsError,
    attestContactAddressesThunk,
    runContactAddressIssuance,
} from '@suite-common/contacts';
import {
    type ReceiveRootState,
    selectCurrentFreshAddress,
    selectTouchedAddresses,
} from '@suite-common/receive';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectIsAccountUtxoBased,
    selectPendingAccountAddresses,
} from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';
import { type Result, err, ok } from '@trezor/type-utils';

type GetFreshContactAddressesState = AccountsRootState &
    TransactionsRootState &
    ReceiveRootState &
    SelectLabeledUnusedAddressesState;

/**
 * Up to `count` of the account's fresh receive addresses for contacts. Like "Reveal next
 * address", it skips every address Suite already handed out, labeled, issued to a contact or
 * used, and the one the Receive tab shows, so a contact never gets an address someone else may
 * pay to.
 */
export const getFreshContactAddresses = (
    state: GetFreshContactAddressesState,
    account: Account,
    count: number,
) =>
    getReceiveAddressesToAdd({
        account,
        touchedAddresses: selectTouchedAddresses(state, account.key),
        labeledUnusedAddresses: selectLabeledUnusedAddresses(state, account),
        pendingAddresses: selectPendingAccountAddresses(state, account.key),
        currentFreshAddress: selectCurrentFreshAddress(state, account.key),
        isAccountUtxoBased: selectIsAccountUtxoBased(state, account.key),
        count,
    });

type ShareContactAddressThunkParams = {
    accountKey: AccountKey;
};

export type ShareContactAddressThunkState = GetFreshContactAddressesState &
    AttestContactAddressesThunkState;

/**
 * Shares the account's next fresh receive address with a contact, as the Trezor attests it. It
 * names no contact, so Suite keeps the address only as touched.
 */
export const shareContactAddressThunk = createThunk<
    Result<ContactAddressShare, ContactsError>,
    ShareContactAddressThunkParams,
    { state: ShareContactAddressThunkState }
>('@suite/contacts/shareContactAddressThunk', ({ accountKey }, { dispatch, getState }) => {
    const staticSessionId = selectAccountByKey(getState(), accountKey)?.deviceState;

    if (!staticSessionId) {
        return err({ type: 'UnsupportedAccount' });
    }

    // In the wallet's issuance queue, so an answer running meanwhile cannot pick the same address.
    return runContactAddressIssuance(
        async (): Promise<Result<ContactAddressShare, ContactsError>> => {
            const account = selectAccountByKey(getState(), accountKey);

            if (!account) {
                return err({ type: 'UnsupportedAccount' });
            }

            const [address] = getFreshContactAddresses(getState(), account, 1);

            if (!address) {
                return err({ type: 'NoFreshAddress' });
            }

            const attested = await dispatch(
                attestContactAddressesThunk({ accountKey, addresses: [address] }),
            ).unwrap();

            if (!attested.success) {
                return attested;
            }

            const [share] = attested.payload;

            return share ? ok(share) : err({ type: 'NotAttested' });
        },
        staticSessionId,
    );
});
