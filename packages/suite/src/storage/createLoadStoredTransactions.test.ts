import { mockAccountKey } from '@suite-common/wallet-types/mocks';

import { createLoadStoredTransactions } from './createLoadStoredTransactions';
import { type EarlyStorageRead } from './readStorageEarly';
import { readStoredState } from './readStoredState';
import { type StoredTransactions, readStoredTransactions } from './readStoredTransactions';
import { createInMemoryDbMock } from '../../mocks/createInMemoryDbMock';

const setup = async () => {
    const db = createInMemoryDbMock({ dispatch: jest.fn(), reloadApp: jest.fn() });
    await db.addItem('phishing', ['stored'], mockAccountKey());

    // Stands out from what the database holds, so the test can tell which one was used.
    const early: StoredTransactions = {
        txs: [],
        phishing: [{ key: mockAccountKey(), value: ['early'] }],
    };
    const earlyRead: EarlyStorageRead = {
        version: db.version,
        stored: await readStoredState(db),
        transactions: Promise.resolve(early),
        closed: Promise.resolve(),
    };

    return { db, early, earlyRead, stored: await readStoredTransactions(db) };
};

describe(createLoadStoredTransactions.name, () => {
    it('uses the early read made at the version the app opened', async () => {
        const { db, early, earlyRead } = await setup();

        const loadStoredTransactions = createLoadStoredTransactions({
            db,
            earlyStorageRead: Promise.resolve(earlyRead),
        });

        expect(await loadStoredTransactions()).toBe(early);
    });

    it('drops the early read once used, so that it does not stay in memory', async () => {
        const { db, earlyRead, stored } = await setup();
        const loadStoredTransactions = createLoadStoredTransactions({
            db,
            earlyStorageRead: Promise.resolve(earlyRead),
        });
        await loadStoredTransactions();

        expect(await loadStoredTransactions()).toEqual(stored);
    });

    it.each<[string, (earlyRead: EarlyStorageRead) => EarlyStorageRead | undefined]>([
        ['there was no early read', () => undefined],
        [
            'the database was upgraded after the early read',
            earlyRead => ({ ...earlyRead, version: earlyRead.version - 1 }),
        ],
        [
            'the early read of the transactions failed',
            earlyRead => ({ ...earlyRead, transactions: Promise.reject(new Error('early')) }),
        ],
    ])('reads the database when %s', async (_, change) => {
        const { db, earlyRead, stored } = await setup();

        const loadStoredTransactions = createLoadStoredTransactions({
            db,
            earlyStorageRead: Promise.resolve(change(earlyRead)),
        });

        expect(await loadStoredTransactions()).toEqual(stored);
    });

    it('fails when the database cannot be read, so that startup can stop', async () => {
        const { db } = await setup();
        jest.spyOn(db, 'getItemsInBatches').mockRejectedValue(new Error('unreadable'));

        await expect(createLoadStoredTransactions({ db })()).rejects.toThrow('unreadable');
    });

    it('returns nothing when the browser has no IndexedDB', async () => {
        const { db } = await setup();
        jest.spyOn(db, 'isSupported').mockReturnValue(false);

        expect(await createLoadStoredTransactions({ db })()).toEqual({ txs: [], phishing: [] });
    });
});
