import {
    type IDBPCursor,
    type IDBPDatabase,
    type IDBPTransaction,
    type StoreNames,
    openDB,
} from 'idb';

import { getAllInBatches } from '@trezor/suite-storage';

import { SUITE_DB_NAME } from './Db';
import type { SuiteDBSchema } from './definitions';
import { type StoragePayloadDb, type StoredState, readStoredState } from './readStoredState';
import {
    type StoredTransactions,
    type StoredTransactionsDb,
    readStoredTransactions,
} from './readStoredTransactions';

export type EarlyStorageRead = {
    version: number;
    stored: StoredState;
    /**
     * Still being read when the rest is ready.
     */
    transactions: Promise<StoredTransactions>;
    /**
     * Resolves once the connection is closed. An open one would block an upgrade of the database.
     */
    closed: Promise<void>;
};

type StorageTransaction = IDBPTransaction<SuiteDBSchema, StoreNames<SuiteDBSchema>[]>;

/** Unlike the app's own reads, these throw on a missing store. */
const createReader = (
    transaction: StorageTransaction,
): StoragePayloadDb & StoredTransactionsDb => ({
    getItemByPK: (store, key) => transaction.objectStore(store).get(key),
    getItemsExtended: store => transaction.objectStore(store).getAll(),
    getItemsInBatches: (store, batchSize) =>
        getAllInBatches(transaction.objectStore(store), batchSize),
    getItemsWithKeys: async store => {
        const objectStore = transaction.objectStore(store);
        const [keys, values] = await Promise.all([objectStore.getAllKeys(), objectStore.getAll()]);

        return values.map((value, index) => ({
            // The app reads these with a cursor, whose key has this type.
            key: keys[index] as IDBPCursor<SuiteDBSchema, [typeof store], typeof store>['key'],
            value,
        }));
    },
});

/**
 * Reads the stored state before the app's own code has loaded, at whatever version the database has.
 * It resolves without waiting for the transactions, which can take much longer than the rest.
 *
 * Any problem gives undefined: the app then reads the storage itself and reports what is wrong,
 * which cannot be done from here, before Sentry has started.
 */
export const readStorageEarly = async (): Promise<EarlyStorageRead | undefined> => {
    let connection: IDBPDatabase<SuiteDBSchema> | undefined;
    let closed: Promise<void> | undefined;

    try {
        connection = await openDB<SuiteDBSchema>(SUITE_DB_NAME, undefined, {
            // Runs only when there is no database yet. Creating it is up to the app.
            upgrade: (_db, _oldVersion, _newVersion, upgradeTransaction) => {
                upgradeTransaction.done.catch(() => {});
                upgradeTransaction.abort();
            },
            // Another tab wants to upgrade. It would be told that it is blocked if this stayed open.
            blocking: () => connection?.close(),
        });
        const transaction = connection.transaction([...connection.objectStoreNames]);
        // A read resolves before its transaction ends, and close() takes effect only after that.
        closed = transaction.done.catch(() => {}).then(() => connection?.close());

        const reader = createReader(transaction);
        const stored = readStoredState(reader);
        // Requests are answered in the order they were made, so this does not hold up the rest.
        const transactions = readStoredTransactions(reader);
        // The app handles the error, but may not have loaded by the time it occurs.
        transactions.catch(() => {});

        return { version: connection.version, stored: await stored, transactions, closed };
    } catch {
        // Without `closed`, not even the transaction could start.
        await (closed ?? connection?.close());

        return undefined;
    }
};

export type EarlyStorageReadDep = { earlyStorageRead: ReturnType<typeof readStorageEarly> };
