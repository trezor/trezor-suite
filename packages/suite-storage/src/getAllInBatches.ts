import { type IDBPObjectStore, type StoreNames, type StoreValue } from 'idb';

/**
 * Reads a whole object store like `getAll()`, with one request per batch.
 * The browser creates all objects of an answer in one task, which blocks the page when there are many.
 */
export const getAllInBatches = async <
    TDBStructure,
    TTransactionStores extends ArrayLike<StoreNames<TDBStructure>>,
    TStoreName extends StoreNames<TDBStructure>,
>(
    store: IDBPObjectStore<TDBStructure, TTransactionStores, TStoreName>,
    batchSize: number,
): Promise<StoreValue<TDBStructure, TStoreName>[]> => {
    const items: StoreValue<TDBStructure, TStoreName>[] = [];
    let range: IDBKeyRange | undefined;

    while (true) {
        const [keys, batch] = await Promise.all([
            store.getAllKeys(range, batchSize),
            store.getAll(range, batchSize),
        ]);
        items.push(...batch);

        const lastKey = keys.at(-1);
        if (lastKey === undefined || keys.length < batchSize) return items;

        range = IDBKeyRange.lowerBound(lastKey, true);
    }
};
