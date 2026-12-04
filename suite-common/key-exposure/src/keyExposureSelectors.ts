import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectAccountTransactions,
} from '@suite-common/wallet-core';
import { isPending } from '@suite-common/wallet-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

import {
    type ExposedAddressSummary,
    getExposedAddressSummaries,
} from './getExposedAddressSummaries';
import { getExposedAddresses } from './getExposedAddresses';
import { type KeyExposureSummary, getKeyExposureSummary } from './getKeyExposureSummary';
import { type ExposedAddresses } from './keyExposureTypes';

export type KeyExposureRootState = AccountsRootState & TransactionsRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<KeyExposureRootState>();

const EMPTY_EXPOSED_ADDRESSES: ExposedAddresses = {};

const selectPendingAccountTransactions = createMemoizedSelector(
    [selectAccountTransactions],
    transactions => returnStableArrayIfEmpty(transactions.filter(isPending)),
);

/**
 * Addresses of the account whose public key is already on chain, keyed by address.
 *
 * Derived from data the account already carries plus its pending transactions, so it costs no
 * extra backend call.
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

/** Exposed addresses that still hold coins, largest holding first. */
export const selectExposedAddressSummariesByAccountKey = createMemoizedSelector(
    [selectAccountByKey, selectExposedAddressesByAccountKey],
    (account, exposedAddresses) =>
        account
            ? returnStableArrayIfEmpty(getExposedAddressSummaries({ account, exposedAddresses }))
            : returnStableArrayIfEmpty<ExposedAddressSummary>(),
);

/** UTXOs whose address has been spent from, i.e. the ones that spending would protect again. */
export const selectSpentFromUtxosByAccountKey = createMemoizedSelector(
    [selectAccountByKey, selectExposedAddressesByAccountKey],
    (account, exposedAddresses) =>
        returnStableArrayIfEmpty(
            account?.utxo?.filter(utxo => exposedAddresses[utxo.address] === 'spent-from'),
        ),
);
