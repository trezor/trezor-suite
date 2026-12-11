/* eslint-disable no-console */
/**
 * wardd [--socket PATH] --data-dir ~/.trezor-ward [--token-file F] [--memory] [--relay URL]
 *                     listens on PATH, by default <data-dir>/wardd.sock (on Windows the named pipe
 *                     \\.\pipe\trezor-wardd-<user>); the socket's directory must be closed to others
 *       [--suite-sync local|dev|prod]
 *                     replicate through Suite Sync: its relay, and its Quota Manager to fund the
 *                     WARD owner (the same endpoints Suite uses). Excludes --relay.
 *       [--quota-manager URL]
 *                     with --relay: the Quota Manager funding owners on that relay
 *       [--verbose]   log every call, its outcome and the device messages it exchanged
 *       [--adversarial-tests]
 *                     allow the ADVERSARIAL TEST methods: serving a device an older state on
 *                     purpose, which it must refuse. For test stacks only.
 *       [--wm URL]    the WARD Manager to use (`wm` process, see wmCli.ts); without it, an
 *                     in-process development WM persisted in the data dir
 *       [--without-wm]
 *                     NO WARD Manager at all, for firmware built `--ward-without-wm` (the MVP):
 *                     a sync is a catch-up the device persists, a write is stored without a WM's
 *                     say. Cannot be combined with --wm.
 *       [--no-roll-forward]
 *                     do not have the device sign accepted transitions again for a WM whose register
 *                     went back (a restored backup); models a host that does not hold them.
 *
 * With no --token-file, a token is generated into `<data-dir>/token` (mode 0600) and reused.
 */
import os from 'os';
import path from 'path';

import { HttpWm, SUITE_SYNC_ENDPOINTS, type SuiteSyncEnvironment } from '@trezor/ward-core';

import { lockDataDir, prepareDataDir, readOrCreateToken } from './dataDir';
import { evoluStores, isStorageError, markEvoluStoresFailed } from './evoluBackend';
import { defaultSocketPath, startServer } from './server';
import { Wardd } from './service';

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const value = (name: string) => {
    const i = args.indexOf(`--${name}`);

    return i >= 0 ? args[i + 1] : undefined;
};

const main = async () => {
    const memory = flag('memory');
    const dataDir = value('data-dir') ?? path.join(os.homedir(), '.trezor-ward');
    await prepareDataDir(dataDir);
    const unlock = await lockDataDir(dataDir);
    // A failing disk ends the affected writes and reopens the stores; anything else is a bug that
    // ends wardd, as it would without this.
    process.on('uncaughtException', error => {
        if (!isStorageError(error)) {
            console.error(error);
            process.exit(1);
        }
        console.error(`wardd: the local store failed (${error.message}); reopening it`);
        markEvoluStoresFailed();
    });
    const verbose = flag('verbose');
    const withoutWm = flag('without-wm');
    if (withoutWm && value('wm')) {
        console.error('--without-wm and --wm cannot be combined');
        process.exit(2);
    }
    // Suite Sync names its relay and Quota Manager together, so a production wardd never pairs
    // the production Quota Manager with a relay that admits any owner, or the other way round.
    const suiteSync = value('suite-sync');
    if (suiteSync !== undefined && !Object.hasOwn(SUITE_SYNC_ENDPOINTS, suiteSync)) {
        console.error(`--suite-sync takes ${Object.keys(SUITE_SYNC_ENDPOINTS).join(', ')}`);
        process.exit(2);
    }
    if (suiteSync !== undefined && (value('relay') || value('quota-manager'))) {
        console.error(
            '--suite-sync names the relay and Quota Manager; drop --relay/--quota-manager',
        );
        process.exit(2);
    }
    if (value('quota-manager') && !value('relay')) {
        console.error('--quota-manager needs the --relay it funds owners on');
        process.exit(2);
    }
    const endpoints =
        suiteSync !== undefined
            ? SUITE_SYNC_ENDPOINTS[suiteSync as SuiteSyncEnvironment]
            : { relayUrl: value('relay'), quotaManagerUrl: value('quota-manager') };
    const log = (line: string) => process.stdout.write(`${new Date().toISOString()} ${line}\n`);
    const wardd = await Wardd.create({
        dataDir: memory ? null : dataDir,
        memory,
        openBackend: memory
            ? undefined
            : evoluStores({
                  dataDir,
                  relayUrl: endpoints.relayUrl,
                  quotaManagerUrl: endpoints.quotaManagerUrl,
              }),
        wm: value('wm') ? new HttpWm(value('wm')!) : undefined,
        withoutWm,
        log: verbose ? log : undefined,
        rollForward: !flag('no-roll-forward'),
    });
    if (value('port') !== undefined || value('origin') !== undefined) {
        console.error('wardd listens on a unix socket now: use --socket PATH, not --port/--origin');
        process.exit(2);
    }
    const server = await startServer({
        log: verbose ? log : undefined,
        wardd,
        token: await readOrCreateToken(dataDir, value('token-file')),
        socketPath: value('socket') ?? defaultSocketPath(dataDir),
        adversarialTests: flag('adversarial-tests'),
    });
    if (flag('adversarial-tests')) {
        console.log('ADVERSARIAL TESTS ENABLED: this wardd will serve older states on request');
    }
    console.log(
        `wardd listening on ${server.socketPath} (data: ${memory ? 'memory' : dataDir}` +
            `${endpoints.relayUrl ? `, relay: ${endpoints.relayUrl}` : ''}` +
            `${endpoints.quotaManagerUrl ? `, quota manager: ${endpoints.quotaManagerUrl}` : ''}` +
            `, WM: ${withoutWm ? 'none (MVP)' : (value('wm') ?? 'in-process')})`,
    );
    const stop = async () => {
        await server.close();
        await wardd.close();
        await unlock();
        process.exit(0);
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
};

main().catch(e => {
    console.error(e);
    process.exit(1);
});
