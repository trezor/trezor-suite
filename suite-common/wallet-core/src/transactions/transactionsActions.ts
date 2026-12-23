import { createAction, freeze } from '@reduxjs/toolkit';

import { type events } from '@suite-common/analytics';
import { type Account, type AccountKey, createAccountKey } from '@suite-common/wallet-types';
import { enhanceTransaction } from '@suite-common/wallet-utils';
import { type AccountTransaction } from '@trezor/connect';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import type { TransactionsState } from './transactionsReducerTypes';

export const TRANSACTIONS_MODULE_PREFIX = '@common/wallet-core/transactions';

type TransactionBroadcastStatusPayload = {
    account: Account;
    flow: events.TransactionBroadcastStatusFlow;
    isCancellation?: boolean;
    isRbf?: boolean;
} & ({ status: 'success'; txid: string; prevTxid?: string } | { status: 'error' });

const transactionBroadcastStatus = createAction<TransactionBroadcastStatusPayload>(
    `${TRANSACTIONS_MODULE_PREFIX}/transactionBroadcastStatus`,
);

const resetTransaction = createAction(
    `${TRANSACTIONS_MODULE_PREFIX}/resetTransaction`,
    (payload: { account: Account }) => ({ payload }),
);

const replaceTransaction = createAction(
    `${TRANSACTIONS_MODULE_PREFIX}/replaceTransaction`,
    (payload: { key: AccountKey; txid: string; tx: WalletAccountTransaction }) => ({ payload }),
);

const removeTransaction = createAction(
    `${TRANSACTIONS_MODULE_PREFIX}/removeTransaction`,
    (payload: { account: Account; txs: { txid: string }[] }) => ({ payload }),
);

const markTransactionAsNotScam = createAction(
    `${TRANSACTIONS_MODULE_PREFIX}/markTransactionAsNotScam`,
    (payload: { key: AccountKey; txid: string; isMarkedAsNotScam: boolean }) => ({ payload }),
);

type AddTransactionActionProps = {
    transactions: (AccountTransaction & Partial<WalletAccountTransaction>)[];
    account: Account;
    page?: number;
    perPage?: number;
};

type AddTransactionActionResult = {
    payload: {
        transactions: WalletAccountTransaction[];
        account: Account;
        page?: number;
        perPage?: number;
    };
};

const addTransaction = createAction(
    `${TRANSACTIONS_MODULE_PREFIX}/addTransaction`,
    ({
        transactions,
        account,
        page,
        perPage,
    }: AddTransactionActionProps): AddTransactionActionResult => ({
        payload: {
            transactions: transactions.map(t => enhanceTransaction(t, account)),
            account,
            page,
            perPage,
        },
    }),
);

/**
 * Transactions as they were stored, with their position in the account's list.
 */
type RestoreTransactionsParams = {
    txs: { tx: WalletAccountTransaction; order: number }[];
    phishing: { key: AccountKey; value: string[] }[];
};

/**
 * Fills the state from the storage at startup, before accounts start to sync.
 */
const restoreTransactions = createAction(
    `${TRANSACTIONS_MODULE_PREFIX}/restoreTransactions`,
    ({ txs, phishing }: RestoreTransactionsParams) => {
        const transactions: TransactionsState['transactions'] = {};

        // Filling each list in its own order keeps it compact in memory.
        txs.toSorted((a, b) => a.order - b.order).forEach(({ tx, order }) => {
            const accountKey = createAccountKey({
                accountDescriptor: tx.descriptor,
                networkSymbol: tx.symbol,
                deviceStaticSessionId: tx.deviceState,
            });
            const accountTransactions = (transactions[accountKey] ??= []);
            accountTransactions[order] = tx;
        });

        return {
            payload: {
                // Immer skips frozen objects; otherwise it walks every transaction again on each pass.
                transactions: freeze(transactions, true),
                phishing: Object.fromEntries(phishing.map(({ key, value }) => [key, value])),
            },
        };
    },
);

export const transactionsActions = {
    transactionBroadcastStatus,
    addTransaction,
    replaceTransaction,
    removeTransaction,
    resetTransaction,
    markTransactionAsNotScam,
    restoreTransactions,
} as const;
