import { type Db } from './Db';

export type StoredTransactionsDb = Pick<Db, 'getItemsInBatches' | 'getItemsWithKeys'>;

// The browser needs about 2 ms to turn this many stored transactions into objects.
const TRANSACTIONS_PER_BATCH = 250;

/**
 * Reads what `wallet.transactions` is restored from. Free of app imports, like `readStoredState`.
 */
export const readStoredTransactions = async (db: StoredTransactionsDb) => {
    const [txs, phishing] = await Promise.all([
        db.getItemsInBatches('txs', TRANSACTIONS_PER_BATCH),
        db.getItemsWithKeys('phishing'),
    ]);

    return { txs, phishing };
};

export type StoredTransactions = Awaited<ReturnType<typeof readStoredTransactions>>;
