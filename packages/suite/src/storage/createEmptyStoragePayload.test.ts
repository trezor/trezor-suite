import { createMockDeps } from '@trezor/dependency-injection';

import { createEmptyStoragePayload } from './createEmptyStoragePayload';
import { type StoragePayloadDb, readStoredState } from './readStoredState';
import { type StoredTransactionsDb, readStoredTransactions } from './readStoredTransactions';
import { toStoragePayload } from './toStoragePayload';

describe(createEmptyStoragePayload.name, () => {
    it('matches the payload read from an empty database, key for key', async () => {
        const db = createMockDeps<StoragePayloadDb & StoredTransactionsDb>({
            getItemByPK: () => Promise.resolve(undefined),
            getItemsExtended: () => Promise.resolve([]),
            getItemsWithKeys: () => Promise.resolve([]),
            getItemsInBatches: () => Promise.resolve([]),
        });

        const loaded = {
            ...toStoragePayload(await readStoredState(db)),
            ...(await readStoredTransactions(db)),
        };
        const empty = createEmptyStoragePayload();

        expect(Object.keys(empty)).toEqual(Object.keys(loaded));
        expect(empty).toEqual(loaded);
    });
});
