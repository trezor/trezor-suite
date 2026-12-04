import { createMigration } from '@suite/idb-migration-utils';

import type { SuiteDBSchema } from '#src/storage/definitions';

export default createMigration<SuiteDBSchema>('26.12.0.2', db => {
    db.createObjectStore('encryptedDevices', { keyPath: 'id' });
    db.createObjectStore('encryptedAccounts', { keyPath: 'id' }).createIndex(
        'deviceState',
        'deviceState',
        { unique: false },
    );
});
