import { type AccountKey, createAccountKey } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { type DBWalletAccountTransaction } from './definitions';

export type AccountTransactionRows = {
    /**
     * Sparse where a page was not fetched yet, as in Redux.
     */
    transactions: WalletAccountTransaction[];
    /**
     * `order` of the first slot.
     * Negative once transactions were prepended, so that they do not renumber the other rows.
     */
    firstOrder: number;
    /**
     * Two rows claim one slot, so `transactions` holds only the last of them.
     */
    hasSlotConflict: boolean;
};

const getRowsByAccountKey = (rows: readonly DBWalletAccountTransaction[]) => {
    const rowsByAccountKey = new Map<AccountKey, DBWalletAccountTransaction[]>();

    rows.forEach(row => {
        const accountKey = createAccountKey({
            accountDescriptor: row.tx.descriptor,
            networkSymbol: row.tx.symbol,
            deviceStaticSessionId: row.tx.deviceState,
        });
        const accountRows = rowsByAccountKey.get(accountKey);

        if (accountRows) {
            accountRows.push(row);
        } else {
            rowsByAccountKey.set(accountKey, [row]);
        }
    });

    return rowsByAccountKey;
};

const restoreAccountTransactions = (
    accountRows: readonly DBWalletAccountTransaction[],
): AccountTransactionRows => {
    // The lowest `order` is positive when the pages before it were not fetched.
    const firstOrder = accountRows.reduce((lowest, { order }) => Math.min(lowest, order), 0);
    const transactions: WalletAccountTransaction[] = [];
    let hasSlotConflict = false;

    accountRows.forEach(({ tx, order }) => {
        const slot = order - firstOrder;

        hasSlotConflict ||= transactions[slot] !== undefined;
        transactions[slot] = tx;
    });

    return { transactions, firstOrder, hasSlotConflict };
};

/**
 * Restores each account's transaction list from the rows of the `txs` store.
 */
export const groupTransactionRows = (rows: readonly DBWalletAccountTransaction[]) =>
    new Map(
        Array.from(getRowsByAccountKey(rows), ([accountKey, accountRows]) => [
            accountKey,
            restoreAccountTransactions(accountRows),
        ]),
    );
