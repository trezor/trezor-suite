import { createContext } from 'react';

import { type AccountKey } from '@suite-common/wallet-types';

export type TransactionRowTarget = {
    accountKey: AccountKey;
    txid: string;
};

export type TransactionRowSelection = {
    /** The row whose details are open, so it can stay highlighted. */
    selected: TransactionRowTarget | null;
    /** Takes the place of the transaction detail modal when a row is clicked. */
    onRowSelect: (target: TransactionRowTarget) => void;
    /**
     * Rows announce themselves, so the list's owner can step through what is on screen without
     * reading transaction data back out of the page. Returns the function that removes the row.
     */
    registerRow: (target: TransactionRowTarget) => () => void;
};

export const getTransactionRowKey = ({ accountKey, txid }: TransactionRowTarget) =>
    `${accountKey}:${txid}`;

/**
 * Lets a list open a transaction somewhere other than the modal, such as a side panel, without
 * threading a handler through every layer between the list and its rows. Without a provider the
 * rows open the modal as before.
 */
export const TransactionRowSelectionContext = createContext<TransactionRowSelection | null>(null);
