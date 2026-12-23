import {
    type IDBPCursor,
    type IDBPDatabase,
    type IDBPTransaction,
    type StoreNames,
    openDB,
} from 'idb';

import { SUITE_DB_NAME } from './Db';
import type { SuiteDBSchema } from './definitions';
import { type StoragePayloadDb, type StoredState, readStoredState } from './readStoredState';

export type EarlyStorageRead = { version: number; stored: StoredState };

type StorageTransaction = IDBPTransaction<SuiteDBSchema, StoreNames<SuiteDBSchema>[]>;

/** Unlike the app's own reads, these throw on a missing store. */
const createReader = (transaction: StorageTransaction): StoragePayloadDb => ({
    getItemByPK: (store, key) => transaction.objectStore(store).get(key),
    getItemsExtended: (store, indexName) => {
        const objectStore = transaction.objectStore(store);

        return indexName ? objectStore.index(indexName).getAll() : objectStore.getAll();
    },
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
 * Reads the stored state before the app's own code has loaded. It opens the database at whatever
 * version it has and settles only once that connection is closed: an open one would block the
 * upgrade the app may have to run.
 *
 * Any problem gives undefined: the app then reads the storage itself and reports what is wrong,
 * which cannot be done from here, before Sentry has started.
 */
export const readStorageEarly = async (): Promise<EarlyStorageRead | undefined> => {
    let connection: IDBPDatabase<SuiteDBSchema> | undefined;
    let transaction: StorageTransaction | undefined;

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
        transaction = connection.transaction([...connection.objectStoreNames]);

        return {
            version: connection.version,
            stored: await readStoredState(createReader(transaction)),
        };
    } catch {
        return undefined;
    } finally {
        // A read resolves before its transaction ends, and close() takes effect only after that.
        await transaction?.done.catch(() => {});
        connection?.close();
    }
};

export type EarlyStorageReadDep = { earlyStorageRead: ReturnType<typeof readStorageEarly> };
