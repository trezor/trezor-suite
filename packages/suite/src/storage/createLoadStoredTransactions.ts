import { type DbDep } from './Db';
import { type EarlyStorageReadDep } from './readStorageEarly';
import { type StoredTransactions, readStoredTransactions } from './readStoredTransactions';

type LoadStoredTransactionsDeps = DbDep & Partial<EarlyStorageReadDep>;

export type LoadStoredTransactions = () => Promise<StoredTransactions>;

export type LoadStoredTransactionsDep = { loadStoredTransactions: LoadStoredTransactions };

export const createLoadStoredTransactions = (
    deps: LoadStoredTransactionsDeps,
): LoadStoredTransactions => {
    const { db } = deps;
    // Dropped once used, like in `createPreloadStore`, or it would stay in memory.
    let { earlyStorageRead } = deps;

    return async () => {
        if (!db.isSupported()) return { txs: [], phishing: [] };

        const earlyRead = await earlyStorageRead;
        earlyStorageRead = undefined;

        // A different version means the database was upgraded after the early read.
        const currentRead = earlyRead?.version === db.version ? earlyRead : undefined;
        // When the early read failed, the second one decides whether the database is broken.
        const transactions = await currentRead?.transactions.catch(() => undefined);

        return transactions ?? readStoredTransactions(db);
    };
};
