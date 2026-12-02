import { type IDBPDatabase, openDB } from 'idb';

import { installFakeIndexedDb } from '@suite-common/test-utils/fakeIndexedDb';

import { type SuiteDBSchema } from '#src/storage/definitions';

import migration from './26.12.0.2';

describe('migration 26.12.0.2', () => {
    beforeAll(() => {
        installFakeIndexedDb();
    });

    it('creates the stores of the encrypted devices and accounts', async () => {
        const db = await openDB<SuiteDBSchema>('suite-idb-test-26.12.0.2', 1, {
            async upgrade(upgradeDb: IDBPDatabase<SuiteDBSchema>, _oldVersion, _newVersion, tx) {
                await migration.migrate(upgradeDb, tx);
            },
        });

        const record = { id: 'id', deviceState: 'state@device:0', encrypted: 'ab' };
        await db.put('encryptedAccounts', record as SuiteDBSchema['encryptedAccounts']['value']);
        await db.put('encryptedDevices', record as SuiteDBSchema['encryptedDevices']['value']);

        expect(
            await db.getAllFromIndex('encryptedAccounts', 'deviceState', 'state@device:0'),
        ).toEqual([record]);
        expect(await db.get('encryptedDevices', 'id')).toEqual(record);
        db.close();
    });
});
