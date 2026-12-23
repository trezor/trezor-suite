import { createDeferred, resolveAfter } from '@trezor/utils';

import { storageLoad } from '#src/actions/suite/storageLifecycleActions';
import { type EarlyStorageRead } from '#src/storage/readStorageEarly';
import { readStoredState } from '#src/storage/readStoredState';
import { toStoragePayload } from '#src/storage/toStoragePayload';

import { createPreloadStore } from './createPreloadStore';
import { createInMemoryDbMock } from '../../../mocks/createInMemoryDbMock';

const setup = async () => {
    const db = createInMemoryDbMock({ dispatch: jest.fn(), reloadApp: jest.fn() });
    await db.addItem('coinjoinDebugSettings', {}, 'debug', true);
    const stored = await readStoredState(db);

    // Stands out from what the database holds, so the test can tell which one was used.
    const marked: EarlyStorageRead = {
        version: db.version,
        stored: { ...stored, coinjoinDebugSettings: { marked: true } as never },
        transactions: Promise.resolve({ txs: [], phishing: [] }),
        closed: Promise.resolve(),
    };

    return { db, stored, marked };
};

describe(createPreloadStore.name, () => {
    it('uses the early read made at the version the app opened', async () => {
        const { db, marked } = await setup();

        const action = await createPreloadStore({
            db,
            earlyStorageRead: Promise.resolve(marked),
        })();

        expect(action).toEqual(storageLoad(toStoragePayload(marked.stored)));
    });

    it('drops the early read once used, so that it does not stay in memory', async () => {
        const { db, stored, marked } = await setup();
        const preloadStore = createPreloadStore({ db, earlyStorageRead: Promise.resolve(marked) });
        await preloadStore();

        expect(await preloadStore()).toEqual(storageLoad(toStoragePayload(stored)));
    });

    it('reads the database again when it was upgraded after the early read', async () => {
        const { db, stored, marked } = await setup();

        const action = await createPreloadStore({
            db,
            earlyStorageRead: Promise.resolve({ ...marked, version: marked.version - 1 }),
        })();

        expect(action).toEqual(storageLoad(toStoragePayload(stored)));
    });

    it('does not wait for the transactions', async () => {
        const { db, marked } = await setup();
        const pending = new Promise<never>(() => {});

        const action = await createPreloadStore({
            db,
            earlyStorageRead: Promise.resolve({
                ...marked,
                transactions: pending,
                closed: pending,
            }),
        })();

        expect(action).toEqual(storageLoad(toStoragePayload(marked.stored)));
    });

    it('upgrades the database only after the early read has closed its connection', async () => {
        const { db, marked } = await setup();
        const closed = createDeferred<void>();
        const getDB = jest.spyOn(db, 'getDB');

        const preloading = createPreloadStore({
            db,
            earlyStorageRead: Promise.resolve({
                ...marked,
                version: marked.version - 1,
                closed: closed.promise,
            }),
        })();
        await resolveAfter(0);
        expect(getDB).not.toHaveBeenCalled();

        closed.resolve();
        await preloading;
        expect(getDB).toHaveBeenCalled();
    });
});
