import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import { asCoinSymbol } from '@trezor/connect-common';
import type {
    GetUtxoTransactionsAccountDep,
    StoreAccountTransactionsDep,
    StoreAccountTransactionsParams,
} from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';

export type FetchBitcoinUtxoTransactionsDeps = GetTrezorBlockchainDep<'getTransactions'> &
    GetUtxoTransactionsAccountDep &
    StoreAccountTransactionsDep;

export type FetchBitcoinUtxoTransactionsParams = {
    accountKey: string;
    /** Aborting it keeps the fetched transactions out of the store. */
    signal?: AbortSignal;
};

export type FetchBitcoinUtxoTransactionsError = 'account-not-found' | 'fetch-failed' | 'aborted';

export type FetchedBitcoinUtxoTransactions = StoreAccountTransactionsParams['transactions'];

/**
 * Fetches the transactions that created the account's unspent outputs, stores them and returns
 * them, so every UTXO can be shown with the details of its transaction (for example its
 * timestamp). Returns no transactions when there was nothing to fetch.
 */
export type FetchBitcoinUtxoTransactions = (
    params: FetchBitcoinUtxoTransactionsParams,
) => Promise<Result<FetchedBitcoinUtxoTransactions, FetchBitcoinUtxoTransactionsError>>;

export type FetchBitcoinUtxoTransactionsDep = {
    fetchBitcoinUtxoTransactions: FetchBitcoinUtxoTransactions;
};

export const createFetchBitcoinUtxoTransactions =
    (deps: FetchBitcoinUtxoTransactionsDeps): FetchBitcoinUtxoTransactions =>
    async ({ accountKey, signal }) => {
        const account = deps.getUtxoTransactionsAccount(accountKey);
        if (!account) return err('account-not-found');

        if (account.utxoTxids.length === 0) return ok([]);

        // The coinjoin backend already stores every transaction of the account. The blockchain
        // backend does not know the account, so its copies would come back unlinked from it (type
        // 'unknown', no owned inputs or outputs) and replace the stored ones.
        if (!account.isSyncedByTrezorConnect) return ok([]);

        const result = await deps.getTrezorBlockchain().getTransactions({
            coin: asCoinSymbol(account.symbol),
            txs: [...account.utxoTxids],
            descriptor: account.descriptor,
        });

        if (signal?.aborted) return err('aborted');
        if (!result.success) return err('fetch-failed');

        deps.storeAccountTransactions({ accountKey, transactions: result.payload });

        return ok(result.payload);
    };
