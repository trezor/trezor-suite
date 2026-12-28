import { type SuiteSettingsRootState, selectHasExperimentalFeature } from '@suite/settings';
import {
    type TransactionsRootState,
    selectAllPendingTransactions,
} from '@suite-common/wallet-core';
import { createWeakMapSelector } from '@trezor/redux-utils';

import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from '../multichainAccounts/multichainAccountSelectors';

export const selectIsNorthStarEnabled = (state: SuiteSettingsRootState) =>
    selectHasExperimentalFeature('north-star')(state);

type PendingTransactionCountState = MultichainAccountsRootState & TransactionsRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<PendingTransactionCountState>();

/**
 * Pending transactions of the wallet on screen. A failed transaction is not pending, so it never
 * counts.
 */
export const selectPendingTransactionCount = createMemoizedSelector(
    [selectMultichainAccounts, selectAllPendingTransactions],
    (multichainAccounts, pendingByAccount) => {
        const txids = new Set<string>();

        multichainAccounts
            .flatMap(({ accountKeys }) => accountKeys)
            .forEach(accountKey =>
                (pendingByAccount[accountKey] ?? []).forEach(({ txid }) => txids.add(txid)),
            );

        return txids.size;
    },
);
