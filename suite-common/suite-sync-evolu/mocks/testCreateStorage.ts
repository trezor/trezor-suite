import { type Evolu, createOwnerWebSocketTransport, createWebSocket } from '@evolu/common';

import {
    type SuiteSyncOwner,
    type SuiteSyncStorage,
    type SuiteSyncTable,
    asSuiteSyncOwnerId,
    asSuiteSyncOwnerSecretHex,
} from '@suite-common/suite-sync-storage';

import { testCreateRunWithEvoluDeps } from './testCreateRunWithEvoluDeps';
import { createEvoluInstanceFactory } from '../src/createEvoluInstance';
import { createEvoluStorageFactory } from '../src/evoluStorage';
import type { Schema } from '../src/schema';

const suiteSyncOwner: SuiteSyncOwner = {
    ownerId: asSuiteSyncOwnerId('yg0UgROParTpm60ltI3hDw'),
    ownerSecret: asSuiteSyncOwnerSecretHex(
        'e17818d7c458f171885280eeef2d70078c6842b51e18ec6f2f8c9f44d3d171fd0f49a3aeff32a560d7f823321fcd24f8d8773ffa59855c6447b11af88a2fd7b5',
    ),
};

type TestStorage = AsyncDisposable & {
    evolu: Evolu<typeof Schema>;
    storage: SuiteSyncStorage;
};

/**
 * One Suite's storage of a wallet. Every call is another Suite with the same wallet. `evolu` is the
 * database under the storage, for rows that the storage itself would not write.
 */
export const testCreateStorage = async (): Promise<TestStorage> => {
    const run = testCreateRunWithEvoluDeps({ createWebSocket });
    const evolu = await createEvoluInstanceFactory({ run })({ suiteSyncOwner });
    const storageResult = await createEvoluStorageFactory({
        evoluInstanceFactory: () => Promise.resolve(evolu),
        createOwnerWebSocketTransport,
    })({ suiteSyncOwner });

    if (!storageResult.success) {
        throw new Error(storageResult.error.message);
    }

    const storage = storageResult.payload;

    return {
        evolu,
        storage,
        [Symbol.asyncDispose]: async () => {
            await storage.dispose();
            await run[Symbol.asyncDispose]();
        },
    };
};

// Shorter than Jest's own timeout, after which a test would not dispose its Suites and its relay,
// and their open connections would keep Jest running.
const WAIT_FOR_ROWS_TIMEOUT_MS = 4_000;

/** Resolves with the table's rows once they match. */
export const testWaitForRows = <T extends object>(
    table: SuiteSyncTable<T>,
    isExpected: (rows: T[]) => boolean,
) =>
    new Promise<T[]>((resolve, reject) => {
        let lastRows: T[] = [];
        const timeout = setTimeout(
            () => reject(new Error(`Rows did not match, last: ${JSON.stringify(lastRows)}`)),
            WAIT_FOR_ROWS_TIMEOUT_MS,
        );

        table.subscribe({
            onChange: rows => {
                lastRows = rows;

                if (isExpected(rows)) {
                    clearTimeout(timeout);
                    resolve(rows);
                }
            },
        });
    });
