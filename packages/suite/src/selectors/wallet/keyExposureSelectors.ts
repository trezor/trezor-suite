import {
    type ExposedAddressSummary,
    type ExposedAddresses,
    type KeyExposureSummary,
    getExposedAddressSummaries,
    getExposedAddresses,
    getKeyExposureSummary,
} from '@suite-common/key-exposure';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectAccountTransactions,
} from '@suite-common/wallet-core';
import { isPending } from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

const createMemoizedSelector = createWeakMapSelector.withTypes<
    AccountsRootState & TransactionsRootState
>();

const EMPTY_EXPOSED_ADDRESSES: ExposedAddresses = {};

const selectPendingAccountTransactions = createMemoizedSelector(
    [selectAccountTransactions],
    transactions => returnStableArrayIfEmpty(transactions.filter(isPending)),
);

/**
 * Addresses of the account whose public key is already on chain, keyed by address.
 *
 * Derived from data the account already carries plus its pending transactions, so it costs no
 * extra backend call. A UTXO inherits the exposure of its address, which makes this the cheapest
 * lookup for per-UTXO rendering as well.
 */
export const selectExposedAddressesByAccountKey = createMemoizedSelector(
    [selectAccountByKey, selectPendingAccountTransactions],
    (account, pendingTransactions) =>
        account ? getExposedAddresses({ account, pendingTransactions }) : EMPTY_EXPOSED_ADDRESSES,
);

export const selectKeyExposureSummaryByAccountKey = createMemoizedSelector(
    [selectAccountByKey, selectExposedAddressesByAccountKey],
    (account, exposedAddresses): KeyExposureSummary | null =>
        account ? getKeyExposureSummary({ account, exposedAddresses }) : null,
);

export const selectExposedAddressSummariesByAccountKey = createMemoizedSelector(
    [selectAccountByKey, selectExposedAddressesByAccountKey],
    (account, exposedAddresses) =>
        account
            ? returnStableArrayIfEmpty(getExposedAddressSummaries({ account, exposedAddresses }))
            : returnStableArrayIfEmpty<ExposedAddressSummary>(),
);

const EMPTY_EXPOSED_ADDRESS_AMOUNTS: Record<string, string> = {};

/**
 * Address -> total amount it still holds, for exposed addresses only.
 *
 * This is what quantum-aware coin selection consumes: it spends exposed addresses first, largest
 * exposure first, so published keys stop guarding funds as soon as the user transacts.
 */
export const selectExposedAddressAmountsByAccountKey = createMemoizedSelector(
    [selectExposedAddressSummariesByAccountKey],
    summaries =>
        summaries.length === 0
            ? EMPTY_EXPOSED_ADDRESS_AMOUNTS
            : Object.fromEntries(summaries.map(({ address, amount }) => [address, amount])),
);
