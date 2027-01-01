/* eslint-disable no-console */
// relay --port 4000 --data-dir DIR [--verbose]
//       [--quota-manager-port 4001 [--device-allowance BYTES]]
//
// A local Evolu relay for wardd (`wardd --relay ws://127.0.0.1:4000`), in its own process. It keeps
// its SQLite file in DIR and logs every message it stores or reads back, by owner, timestamp and
// size: it holds no keys, so the content is ciphertext. `--verbose` also logs every sync exchange.
//
// `--quota-manager-port` runs it as Suite Sync does: it admits only owners with storage at a local
// Quota Manager (suiteSyncDev.ts) on that port and refuses writes beyond it. Ports 4000 and 4001
// are where Suite looks for a local Suite Sync. `--device-allowance` is granted to every device
// that asks, in place of a registration (default 1 MiB, as production registers).

import {
    type CreateSqliteDriver,
    Port,
    type SqliteExecResult,
    createConsole,
    createConsoleFormatter,
    createRun,
} from '@evolu/common';
import { type OwnerIdBytes, ownerIdBytesToOwnerId } from '@evolu/common/local-first';
import { installPolyfills } from '@evolu/common/polyfills';
import { createRelay, createRelayDeps } from '@evolu/nodejs';
import { promises as fs } from 'fs';
import http from 'http';
import path from 'path';
import { parseArgs } from 'util';

import { DevQuotaManager } from './suiteSyncDev';

// Evolu's relay listens on every interface and has no host option, so while `start` runs, a server
// opened with a port alone is bound to 127.0.0.1: the development relay must not serve the network.
const onLoopback = async <T>(start: () => Promise<T>): Promise<T> => {
    const { listen } = http.Server.prototype;
    const listenAny = listen as (this: http.Server, ...args: unknown[]) => http.Server;
    http.Server.prototype.listen = function (this: http.Server, ...args: unknown[]) {
        return args.length === 1 && typeof args[0] === 'number'
            ? listenAny.call(this, args[0], '127.0.0.1')
            : listenAny.apply(this, args);
    } as typeof listen;
    try {
        return await start();
    } finally {
        http.Server.prototype.listen = listen;
    }
};

const stamp = () => new Date().toISOString();
const hex = (bytes: unknown) =>
    bytes instanceof Uint8Array ? Buffer.from(bytes).toString('hex') : String(bytes);

// Logs every message the relay's SQLite driver writes or reads back, and every new owner. The relay
// runs its statements both directly and prepared, so both paths are logged.
const storing =
    (base: CreateSqliteDriver): CreateSqliteDriver =>
    (name, options) =>
    async run => {
        const opened = await base(name, options)(run);
        if (!opened.ok) return opened;
        const driver = opened.value;
        let stored = 0;
        let retrieved = 0;
        const note = (sql: string, parameters: readonly unknown[], result: SqliteExecResult) => {
            const [owner, second, third] = parameters;
            const ownerId = () => ownerIdBytesToOwnerId(owner as OwnerIdBytes);
            if (/insert into evolu_message/i.test(sql) && result.changes > 0) {
                stored += 1;
                const bytes = third instanceof Uint8Array ? third.length : 0;
                console.log(
                    `${stamp()} [store] message #${stored} owner=${ownerId()}` +
                        ` timestamp=${hex(second)} ${bytes}B (encrypted)`,
                );
            } else if (/insert into evolu_writeKey/i.test(sql) && result.changes > 0) {
                console.log(`${stamp()} [store] new owner ${ownerId()}`);
            } else if (/select\s+"change"\s+from evolu_message/i.test(sql)) {
                // A stored message read back, for a client that is behind.
                const change = (result.rows[0] as { change?: unknown } | undefined)?.change;
                retrieved += 1;
                console.log(
                    `${stamp()} [retrieve] message #${retrieved} owner=${ownerId()}` +
                        ` timestamp=${hex(second)}` +
                        ` ${change instanceof Uint8Array ? change.length : 0}B (encrypted)`,
                );
            } else if (/delete from evolu_message/i.test(sql)) {
                console.log(`${stamp()} [store] deleted owner ${ownerId()}'s messages`);
            }
        };

        return {
            ...opened,
            value: {
                ...driver,
                exec: query => {
                    const result = driver.exec(query);
                    note(String(query.sql), query.parameters, result);

                    return result;
                },
                prepare: sql => {
                    const statement = driver.prepare(sql);

                    return {
                        exec: parameters => {
                            const result = statement.exec(parameters);
                            note(String(sql), parameters, result);

                            return result;
                        },
                        [Symbol.dispose]: () => statement[Symbol.dispose](),
                    };
                },
            },
        };
    };

const main = async () => {
    const { values } = parseArgs({
        options: {
            port: { type: 'string', default: '4000' },
            'data-dir': { type: 'string', default: 'evolu-relay' },
            verbose: { type: 'boolean', default: false },
            'quota-manager-port': { type: 'string' },
            'device-allowance': { type: 'string', default: String(1024 * 1024) },
        },
    });
    // Evolu relies on Map.getOrInsertComputed and friends, which Node does not ship yet.
    installPolyfills();
    const port = Number(values.port);
    const dataDir = path.resolve(values['data-dir']);
    await fs.mkdir(dataDir, { recursive: true, mode: 0o700 });
    // The relay opens its SQLite file in the working directory.
    process.chdir(dataDir);

    const console = createConsole({
        level: values.verbose ? 'debug' : 'info',
        formatter: createConsoleFormatter()({ timestampFormat: 'absolute' }),
    });
    const deps = createRelayDeps();
    await using run = createRun({
        ...deps,
        createSqliteDriver: storing(deps.createSqliteDriver),
        console,
    });
    await using disposer = new AsyncDisposableStack();
    const qmPort = values['quota-manager-port'];
    if (qmPort === undefined) {
        disposer.use(
            await onLoopback(() =>
                run.ok(
                    createRelay({
                        port: Port.orThrow(port),
                        // 16 MiB per owner is far above any WARD replica.
                        isOwnerWithinQuota: (_ownerId, requiredBytes) =>
                            requiredBytes <= 16 * 1024 * 1024,
                    }),
                ),
            ),
        );
        globalThis.console.log(
            `evolu relay listening on ws://127.0.0.1:${port} (data: ${dataDir}; admits any owner)`,
        );
    } else {
        const log = (line: string) => globalThis.console.log(`${stamp()} ${line}`);
        const qm = await DevQuotaManager.create({
            deviceAllowance: Number(values['device-allowance']),
            stateFile: path.join(dataDir, 'quota-manager.json'),
            log,
        });
        disposer.use(
            await onLoopback(() =>
                run.ok(
                    createRelay({
                        port: Port.orThrow(port),
                        isOwnerAllowed: ownerId => {
                            const allowed = qm.isOwnerAllowed(ownerId);
                            if (!allowed) log(`[relay] refused owner ${ownerId}: no storage`);

                            return allowed;
                        },
                        isOwnerWithinQuota: (ownerId, requiredBytes) => {
                            const within = qm.isOwnerWithinQuota(ownerId, requiredBytes);
                            if (!within) {
                                log(
                                    `[relay] refused a write for owner ${ownerId}: needs` +
                                        ` ${requiredBytes} B, limit ${qm.ownerLimit(ownerId)} B`,
                                );
                            }

                            return within;
                        },
                    }),
                ),
            ),
        );
        const served = await qm.listen(Number(qmPort));
        disposer.defer(() => served.close());
        globalThis.console.log(
            `evolu relay listening on ws://127.0.0.1:${port} (data: ${dataDir}); quota manager` +
                ` on http://127.0.0.1:${served.port}/ -- admits owners with storage only`,
        );
    }

    await new Promise<void>(resolve => {
        process.once('SIGINT', () => resolve());
        process.once('SIGTERM', () => resolve());
    });
};

main().catch(e => {
    console.error(e);
    process.exit(1);
});
