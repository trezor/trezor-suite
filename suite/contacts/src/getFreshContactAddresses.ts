import {
    type SelectLabeledUnusedAddressesState,
    selectLabeledUnusedAddresses,
} from '@suite/address';
import { getReceiveAddressesToAdd } from '@suite-common/address';
import {
    type ReceiveRootState,
    selectCurrentFreshAddress,
    selectTouchedAddresses,
} from '@suite-common/receive';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectIsAccountUtxoBased,
    selectPendingAccountAddresses,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';

export type GetFreshContactAddressesState = AccountsRootState &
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
