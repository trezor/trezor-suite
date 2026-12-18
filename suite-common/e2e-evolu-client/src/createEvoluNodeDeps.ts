import {
    type CreateSqliteDriverDep,
    type CreateWebSocket,
    createBroadcastChannel,
    createConsole,
    createConsoleStoreOutput,
    createMessageChannel,
    createMessagePort,
    createRun,
    createSharedWorker,
    createWebSocket,
    createWorker,
    ok,
    testCreateLockManager,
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
import { WebSocket } from 'ws';

const isolatedInMemorySqliteDeps: CreateSqliteDriverDep = {
    createSqliteDriver: name => createNodeJsSqliteDriver(name, { mode: 'memory' }),
};

export const createNodeEvoluDeps = () => {
    installPolyfills();

    const consoleStoreOutput = createConsoleStoreOutput();
    const console = createConsole({ output: consoleStoreOutput });
    const lockManager = testCreateLockManager();

    const nodeCreateWebSocket: CreateWebSocket = (url, options) =>
        createWebSocket(url, {
            ...options,
            WebSocketConstructor: WebSocket as unknown as typeof globalThis.WebSocket,
        });

    const sharedWorkerRun = createRun({
        console,
        consoleStoreOutputEntry: consoleStoreOutput.entry,
        createBroadcastChannel,
        createMessageChannel,
        createMessagePort,
        createWebSocket: nodeCreateWebSocket,
        lockManager,
    });

    const dbWorkerRun = createRun({
        console,
        consoleStoreOutputEntry: consoleStoreOutput.entry,
        createBroadcastChannel,
        createMessagePort,
        lockManager,
        createSqliteDriver: isolatedInMemorySqliteDeps.createSqliteDriver,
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
        console,
        createBroadcastChannel,
        createDbWorker,
        createMessageChannel,
        lockManager,
        getDevicePersistence: () => Promise.resolve('Unknown'),
        reloadApp: () => {},
        createStoredWorker: () => sharedWorker,
    });
    const run = createRun(evoluDeps);
    run.onAbort(() => evoluDeps[Symbol.dispose]());

    return run;
};
