import {
    CreateSqliteDriverDep,
    CreateWebSocket,
    createBroadcastChannel,
    createConsoleStoreOutput,
    createMessageChannel,
    createMessagePort,
    createRandomBytes,
    createSharedWorker,
    createWorker,
    ok,
    testCreateLockManager,
    testCreateRun,
} from '@evolu/common';
import {
    type CreateDbWorker,
    type DbWorkerInit,
    type SharedWorkerInput,
    type SharedWorkerOutput,
    createEvoluDeps,
    initSharedWorker,
    startDbWorker,
} from '@evolu/common/local-first';
import { installPolyfills } from '@evolu/common/polyfills';
import { createNodeJsSqliteDriver } from '@evolu/nodejs';

export const testCreateSqliteDeps: CreateSqliteDriverDep = {
    createSqliteDriver: name => createNodeJsSqliteDriver(name, { mode: 'memory' }),
};

type TestCreateRunWithEvoluDepsParams = {
    createWebSocket: CreateWebSocket;
};

export const testCreateRunWithEvoluDeps = ({
    createWebSocket,
}: TestCreateRunWithEvoluDepsParams) => {
    installPolyfills();

    const consoleStoreOutput = createConsoleStoreOutput();
    const lockManager = testCreateLockManager();

    const sharedWorkerRun = testCreateRun({
        consoleStoreOutputEntry: consoleStoreOutput.entry,
        createBroadcastChannel,
        createMessageChannel,
        createMessagePort,
        createWebSocket,
        lockManager,
        // The default is seeded, so two instances would get the same node ID and take each other's
        // changes for their own.
        randomBytes: createRandomBytes(),
    });

    const dbWorkerRun = testCreateRun({
        consoleStoreOutputEntry: consoleStoreOutput.entry,
        createBroadcastChannel,
        createMessagePort,
        lockManager,
        createSqliteDriver: testCreateSqliteDeps.createSqliteDriver,
        // The databases live in memory, so they have no files to delete.
        deleteDatabaseFiles: () => () => ok(),
    });

    const createDbWorker: CreateDbWorker = () =>
        createWorker<DbWorkerInit>(self => {
            dbWorkerRun(startDbWorker(self));
        });

    const sharedWorker = createSharedWorker<SharedWorkerInput, SharedWorkerOutput>(self => {
        sharedWorkerRun(initSharedWorker(self));
    });

    const evoluDeps = createEvoluDeps({
        console: sharedWorkerRun.deps.console,
        createBroadcastChannel,
        createDbWorker,
        createMessageChannel,
        lockManager,
        getDevicePersistence: () => Promise.resolve('Unknown'),
        reloadApp: () => {},
        createStoredWorker: () => sharedWorker,
    });
    const run = testCreateRun(evoluDeps);
    run.onAbort(() => evoluDeps[Symbol.dispose]());

    return run;
};
