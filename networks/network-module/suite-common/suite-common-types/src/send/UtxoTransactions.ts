import type { Transaction } from '@trezor/blockchain-link-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

/** What fetching the transactions behind an account's UTXOs needs to know about the account. */
export type UtxoTransactionsAccount = {
    symbol: NetworkSymbol;
    descriptor: string;
    utxoTxids: readonly string[];
    /**
     * False for an account synced by another backend (coinjoin), which already stores every
     * transaction of the account.
     */
    isSyncedByTrezorConnect: boolean;
};

export type GetUtxoTransactionsAccount = (
    accountKey: string,
) => UtxoTransactionsAccount | undefined;
export type GetUtxoTransactionsAccountDep = {
    getUtxoTransactionsAccount: GetUtxoTransactionsAccount;
};

export type StoreAccountTransactionsParams = {
    accountKey: string;
    transactions: Transaction[];
};

export type StoreAccountTransactions = (params: StoreAccountTransactionsParams) => void;
export type StoreAccountTransactionsDep = {
    storeAccountTransactions: StoreAccountTransactions;
};
