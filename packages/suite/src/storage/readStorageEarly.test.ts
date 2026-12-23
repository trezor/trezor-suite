import { type IDBPDatabase, openDB } from 'idb';

import { testMocks } from '@suite-common/test-utils';
import { installFakeIndexedDb } from '@suite-common/test-utils/fakeIndexedDb';

import { SUITE_DB_NAME } from './Db';
import { readStorageEarly } from './readStorageEarly';
import { readStoredState } from './readStoredState';
import { readStoredTransactions } from './readStoredTransactions';
import { createInMemoryDbMock } from '../../mocks/createInMemoryDbMock';

const createSuiteDb = () => createInMemoryDbMock({ dispatch: jest.fn(), reloadApp: jest.fn() });

const openDbWithOneStore = () =>
    openDB(SUITE_DB_NAME, 1, {
        upgrade: db => {
            db.createObjectStore('suiteSettings');
        },
    });

describe(readStorageEarly.name, () => {
    beforeEach(() => {
        installFakeIndexedDb();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('returns what the app would read, with the version it was read at', async () => {
        const db = createSuiteDb();
        await db.addItem('coinjoinDebugSettings', {}, 'debug', true);
        await db.addItem('phishing', ['a'], 'account' as never);
        await db.addItem('txs', { tx: testMocks.getWalletTransaction(), order: 0 });

        const earlyRead = await readStorageEarly();

        expect(earlyRead).toMatchObject({
            version: db.version,
            stored: await readStoredState(db),
        });
        expect(await earlyRead?.transactions).toEqual(await readStoredTransactions(db));
    });

    it('does not hold up the rest for the transactions', async () => {
        await createSuiteDb().getDB();
        const events: string[] = [];

        const reading = readStorageEarly().then(earlyRead => {
            events.push('rest');

            return earlyRead?.transactions.then(() => events.push('transactions'));
        });
        await reading;

        expect(events).toEqual(['rest', 'transactions']);
    });

    it('returns the rest when the transactions cannot be read', async () => {
        const db = createSuiteDb();
        await db.getDB();
        const { getAll } = IDBObjectStore.prototype;
        jest.spyOn(IDBObjectStore.prototype, 'getAll').mockImplementation(function (
            this: IDBObjectStore,
            ...args
        ) {
            if (this.name === 'txs') throw new Error('unreadable');

            return getAll.apply(this, args);
        });

        const earlyRead = await readStorageEarly();

        expect(earlyRead?.version).toBe(db.version);
        await expect(earlyRead?.transactions).rejects.toThrow('unreadable');
        await expect(earlyRead?.closed).resolves.toBeUndefined();
    });

    it('leaves a missing database for the app to create', async () => {
        await expect(readStorageEarly()).resolves.toBeUndefined();
        await expect(indexedDB.databases()).resolves.toEqual([]);
    });

    it('leaves a database with a missing store for the app to read and report', async () => {
        (await openDbWithOneStore()).close();

        await expect(readStorageEarly()).resolves.toBeUndefined();
    });

    it('makes way for another tab that upgrades the database during the read', async () => {
        const db = createSuiteDb();
        (await db.getDB()).close();
        const blocked = jest.fn();
        let upgrade: Promise<IDBPDatabase> | undefined;
        const { transaction } = IDBDatabase.prototype;
        jest.spyOn(IDBDatabase.prototype, 'transaction').mockImplementationOnce(function (
            this: IDBDatabase,
            ...args
        ) {
            upgrade = openDB(SUITE_DB_NAME, db.version + 1, { blocked });

            return transaction.apply(this, args);
        });

        const earlyRead = await readStorageEarly();
        await earlyRead?.transactions;

        expect((await upgrade)?.version).toBe(db.version + 1);
        expect(blocked).not.toHaveBeenCalled();
    });

    // Chromium reports an upgrade as blocked while a closing connection still runs a transaction.
    // The in-memory database does not, so this checks the order instead.
    it.each([
        ['a read', () => createSuiteDb().getDB()],
        ['a read cut short by a missing store', openDbWithOneStore],
    ])(
        'closes the connection only once its one transaction has ended after %s',
        async (_, openDatabase) => {
            (await openDatabase()).close();

            const events: string[] = [];
            const { transaction, close } = IDBDatabase.prototype;
            jest.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (
                this: IDBDatabase,
                ...args
            ) {
                const started = transaction.apply(this, args);
                started.addEventListener('complete', () => events.push('transaction ended'));

                return started;
            });
            jest.spyOn(IDBDatabase.prototype, 'close').mockImplementation(function (
                this: IDBDatabase,
            ) {
                events.push('connection closed');
                close.apply(this);
            });

            const earlyRead = await readStorageEarly();
            await earlyRead?.closed;

            expect(events).toEqual(['transaction ended', 'connection closed']);
        },
    );
});
