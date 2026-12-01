import {
    Millis,
    createId,
    createIdFromString,
    createStore,
    testCreateDeps,
    testName,
} from '@evolu/common';
import { RelayUrl, type SyncState, testAppOwner } from '@evolu/common/local-first';
import { randomBytes } from '@noble/hashes/utils.js';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';

import { toHex, wardOwnerId } from '@trezor/ward-core';

import { type StoredAttestation, type StoredLink, linkId } from './backend';
import {
    AppendFailed,
    EvoluWardBackend,
    RecoveringWardBackend,
    type ReopenableBackend,
    bodiesFromHistory,
    isStorageError,
    markEvoluStoresFailed,
    settled,
    wardOwner,
    watchSyncState,
} from './evoluBackend';

const link = (toCounter: number): StoredLink => ({
    fromCounter: toCounter - 1,
    fromRoot: null,
    toCounter,
    toRoot: toHex(randomBytes(32)),
    authCommit: toHex(randomBytes(32)),
    operation: 'commit',
    wmSig: toHex(randomBytes(64)),
    changes: [
        {
            entryKey: toHex(randomBytes(32)),
            leaf: { identity: `01${'00'.repeat(28)}bb`, content: `01${'00'.repeat(28)}aa` },
        },
        { entryKey: toHex(randomBytes(32)), leaf: null },
    ],
});

const attestation = (toCounter: number): StoredAttestation => ({
    fromCounter: toCounter - 1,
    fromRoot: null,
    toCounter,
    toRoot: toHex(randomBytes(32)),
    timestamp: 1_700_000_000 + toCounter,
    nonce: toHex(randomBytes(32)),
    signature: toHex(randomBytes(64)),
});

describe('EvoluWardBackend', () => {
    it('opens a store on a relay URL that is not written canonically', async () => {
        const backend = await EvoluWardBackend.open({
            wardId: randomBytes(32),
            wardOwnerSecret: toHex(randomBytes(32)),
            dataDir: null,
            relayUrl: 'ws://127.0.0.1:1',
        });
        await backend.close();
    });

    it('stores a link whole, once, and offers every body its record ever held', async () => {
        const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ward-history-'));
        try {
            const backend = await EvoluWardBackend.open({
                wardId: randomBytes(32),
                wardOwnerSecret: toHex(randomBytes(32)),
                dataDir,
            });
            try {
                const one = link(1);
                const two = link(2);
                await Promise.all([backend.append(one), backend.append(one)]);
                await backend.append(two);
                await backend.append(one);
                const repaired = { ...one, changes: [] };
                await backend.append(repaired);
                await backend.append(repaired);
                const loaded = await backend.load();
                // A rewritten record offers what it held before too: the replica chooses.
                expect(loaded).toHaveLength(3);
                expect(loaded).toEqual(expect.arrayContaining([one, repaired, two]));
                // An identical append writes nothing new: three bodies in Evolu's history.
                const internals = backend as unknown as {
                    evolu: { getQueryRows: (query: unknown) => readonly Record<string, unknown>[] };
                    historyQuery: unknown;
                };
                const bodies = internals.evolu
                    .getQueryRows(internals.historyQuery)
                    .filter(row => row.table === 'wardLink' && row.column === 'body');
                expect(bodies).toHaveLength(3);
            } finally {
                await backend.close();
            }
            // Encrypted at rest: no record's content is in the database file.
            const files = await fs.readdir(dataDir);
            const file = files.find(name => name.endsWith('.db'));
            expect(file).toBeDefined();
            const bytes = await fs.readFile(path.join(dataDir, file!));
            expect(bytes.includes(Buffer.from(link(1).changes[0]!.leaf!.content as string))).toBe(
                false,
            );
            expect(bytes.subarray(0, 15).toString()).not.toBe('SQLite format 3');
        } finally {
            await fs.rm(dataDir, { recursive: true, force: true });
        }
    });

    it('keeps every WM attestation written for a step, apart from the links', async () => {
        const backend = await EvoluWardBackend.open({
            wardId: randomBytes(32),
            wardOwnerSecret: toHex(randomBytes(32)),
            dataDir: null,
        });
        try {
            const one = attestation(1);
            await backend.appendAttestation(one);
            await backend.appendAttestation(one);
            // the same step attested again (a restored WM re-accepting it) replaces the row's
            // value; the one before stays offered, and readers take the newest that verifies
            const again = { ...one, timestamp: one.timestamp + 5, nonce: toHex(randomBytes(32)) };
            await backend.appendAttestation(again);
            const other = attestation(2);
            await backend.appendAttestation(other);
            await backend.append(link(1));
            expect(await backend.loadAttestations()).toHaveLength(3);
            expect(await backend.loadAttestations()).toEqual(
                expect.arrayContaining([one, again, other]),
            );
            expect(await backend.load()).toHaveLength(1);
        } finally {
            await backend.close();
        }
    });

    it("derives the owner id the key holder computes, Evolu's own", () => {
        for (let i = 0; i < 8; i++) {
            const secret = randomBytes(32);

            expect(wardOwnerId(toHex(secret))).toBe(wardOwner(secret).id);
        }
    });

    it('opens the same Evolu owner for the same WARD secret', () => {
        const secret = randomBytes(32);
        expect(wardOwner(secret).id).toBe(wardOwner(secret.slice()).id);
        expect(wardOwner(secret).id).not.toBe(wardOwner(randomBytes(32)).id);
    });
});

describe('settled: an append that always settles', () => {
    it('resolves when Evolu stored the write', async () => {
        await expect(settled(done => setTimeout(done, 5), { timeoutMs: 1000 })).resolves.toBe(
            undefined,
        );
    });

    it('rejects when Evolu could not store it', async () => {
        await expect(
            settled((_done, fail) => setTimeout(() => fail('SqliteError'), 5), { timeoutMs: 1000 }),
        ).rejects.toThrow('Evolu could not store the write: SqliteError');
    });

    it('rejects a write that never settles, after the timeout', async () => {
        await expect(settled(() => {}, { timeoutMs: 20 })).rejects.toThrow(
            'did not settle within 20 ms',
        );
    });

    it('rejects when starting the write throws, and a late answer changes nothing', async () => {
        await expect(
            settled(
                () => {
                    throw new Error('boom');
                },
                { timeoutMs: 1000 },
            ),
        ).rejects.toThrow('boom');
        let late: () => void = () => {};
        const pending = settled(done => (late = done), { timeoutMs: 10 });
        await expect(pending).rejects.toBeInstanceOf(AppendFailed);
        expect(() => late()).not.toThrow();
    });
});

describe('EvoluWardBackend.append when Evolu does not store the write', () => {
    const backendWith = async (upsert: (...args: any[]) => unknown) => {
        const backend = await EvoluWardBackend.open({
            wardId: randomBytes(32),
            wardOwnerSecret: toHex(randomBytes(32)),
            dataDir: null,
            appendTimeoutMs: 50,
        });
        (backend as unknown as { evolu: { upsert: typeof upsert } }).evolu.upsert = upsert;

        return backend;
    };

    it('rejects instead of hanging when no answer comes', async () => {
        const backend = await backendWith(() => ({}));
        try {
            await expect(backend.append(link(1))).rejects.toBeInstanceOf(AppendFailed);
        } finally {
            await backend.close();
        }
    });

    it('rejects when Evolu reports that it could not store it', async () => {
        const backend = await backendWith((_table, _values, options) => {
            options.onError({ type: 'SqliteError' });

            return {};
        });
        try {
            await expect(backend.append(link(1))).rejects.toThrow('SqliteError');
        } finally {
            await backend.close();
        }
    });
});

describe('watchSyncState', () => {
    const transportId = createId<'SyncTransport'>(testCreateDeps());
    const ownerId = testAppOwner.id;
    const transport = (connection: SyncState['transports'][number]['connection']) => ({
        type: 'WebSocket' as const,
        id: transportId,
        label: RelayUrl.orThrow('wss://relay.example/'),
        connection,
    });
    const open = { type: 'Open' as const, openedAt: Millis.orThrow(1000), error: null };
    const closed = {
        type: 'Disconnected' as const,
        disconnectedAt: Millis.orThrow(2000),
        openedAt: Millis.orThrow(1000),
        error: null,
    };
    const state = (
        connection: SyncState['transports'][number]['connection'],
        route: Record<string, unknown>,
    ): SyncState =>
        ({
            transports: [transport(connection)],
            tenants: [
                {
                    type: 'Active',
                    name: testName,
                    owners: [{ type: 'Writable', ownerId, routes: [{ transportId, ...route }] }],
                },
            ],
        }) as unknown as SyncState;
    const pending = {
        type: 'Pending',
        failure: null,
        skippedError: null,
        completeAt: null,
        lastSentAt: null,
        lastReceivedAt: null,
    };
    const complete = {
        type: 'Complete',
        completeAt: Millis.orThrow(1500),
        lastSentAt: Millis.orThrow(1400),
        lastReceivedAt: Millis.orThrow(1500),
    };
    const refused = {
        ...pending,
        failure: { type: 'ProtocolQuotaError', ownerId, at: Millis.orThrow(1600) },
    };

    it('tells the link when the relay connects, answers, refuses for storage and goes away', () => {
        const syncState = createStore<SyncState | null>(null);
        const calls: string[] = [];
        const relayLink = {
            opened: () => calls.push('opened'),
            disconnected: () => calls.push('disconnected'),
            answered: () => calls.push('answered'),
            refusedForQuota: () => calls.push('refused'),
        };
        const stop = watchSyncState(syncState, ownerId, relayLink);

        syncState.set(state(open, pending));
        syncState.set(state(open, complete));
        syncState.set(state(open, complete));
        syncState.set(state(open, refused));
        syncState.set(state(closed, refused));
        stop();
        syncState.set(state(open, complete));

        expect(calls).toEqual(['opened', 'answered', 'refused', 'disconnected']);
    });
});

describe('RecoveringWardBackend', () => {
    // A stand-in store whose appends follow `outcomes`, one per call.
    const standIn = (outcomes: ('ok' | 'failed' | 'broken')[]) => {
        const store = {
            closed: false,
            appended: [] as StoredLink[],
            load: () => Promise.resolve(store.appended),
            loadAttestations: () => Promise.resolve([]),
            appendAttestation: () => Promise.resolve(),
            append: (stored: StoredLink) => {
                const outcome = outcomes.shift() ?? 'ok';
                if (outcome === 'failed') return Promise.reject(new AppendFailed('wedged'));
                if (outcome === 'broken') return Promise.reject(new Error('a bug'));
                store.appended.push(stored);

                return Promise.resolve();
            },
            close: () => {
                store.closed = true;

                return Promise.resolve();
            },
        };

        return store;
    };

    const recovering = (stores: ReturnType<typeof standIn>[]) => {
        const opened: ReturnType<typeof standIn>[] = [];
        const open = (): Promise<ReopenableBackend> => {
            const next = stores.shift()!;
            opened.push(next);

            return Promise.resolve(next);
        };
        const first = stores.shift()!;
        opened.push(first);

        return { backend: new RecoveringWardBackend(open, first), opened };
    };

    it('reopens a store whose write failed, and writes once more on the reopened one', async () => {
        const { backend, opened } = recovering([standIn(['failed']), standIn([])]);
        const one = link(1);

        await backend.append(one);

        expect(opened).toHaveLength(2);
        expect(opened[0]!.closed).toBe(true);
        expect(await backend.load()).toEqual([one]);
        await backend.close();
    });

    it('fails the write when the reopened store fails too, and reopens again before the next', async () => {
        const { backend, opened } = recovering([
            standIn(['failed']),
            standIn(['failed']),
            standIn([]),
        ]);

        await expect(backend.append(link(1))).rejects.toBeInstanceOf(AppendFailed);
        await backend.append(link(1));

        expect(opened).toHaveLength(3);
        await backend.close();
    });

    it('passes on any other error without reopening', async () => {
        const { backend, opened } = recovering([standIn(['broken']), standIn([])]);

        await expect(backend.append(link(1))).rejects.toThrow('a bug');
        expect(opened).toHaveLength(1);
        await backend.close();
    });

    it('reopens every open store before its next use once they are marked failed', async () => {
        const { backend, opened } = recovering([standIn([]), standIn([])]);
        markEvoluStoresFailed();

        await backend.load();

        expect(opened).toHaveLength(2);
        expect(opened[0]!.closed).toBe(true);
        await backend.close();
    });

    it('gives up on a reopen that does not finish in time, and reopens again on the next call', async () => {
        const late = standIn([]);
        const healthy = standIn([]);
        let opens = 0;
        let lateOpened: (store: ReopenableBackend) => void = () => {};
        const open = (): Promise<ReopenableBackend> => {
            opens++;
            if (opens === 1) return new Promise(resolve => (lateOpened = resolve));

            return Promise.resolve(healthy);
        };
        const backend = new RecoveringWardBackend(open, standIn([]), 50);
        markEvoluStoresFailed();

        await expect(backend.load()).rejects.toThrow('did not open within 50 ms');
        lateOpened(late);
        await backend.append(link(1));

        expect(opens).toBe(2);
        expect(late.closed).toBe(true);
        expect(healthy.appended).toHaveLength(1);
        await backend.close();
    });

    it('recovers a real store whose writes never complete, from its files', async () => {
        const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ward-recover-'));
        const options = {
            wardId: randomBytes(32),
            wardOwnerSecret: toHex(randomBytes(32)),
            dataDir,
            appendTimeoutMs: 100,
        };
        let opens = 0;
        const open = async () => {
            const store = await EvoluWardBackend.open(options);
            opens++;
            if (opens === 2) {
                // The first write after this one went in: a mutation that never completes.
                (store as unknown as { evolu: { upsert: () => unknown } }).evolu.upsert =
                    () => ({});
            }

            return store;
        };
        const backend = new RecoveringWardBackend(open, await open());
        try {
            const before = link(1);
            await backend.append(before);
            markEvoluStoresFailed();
            await backend.load();
            const after = link(2);

            await backend.append(after);

            expect(opens).toBe(3);
            expect(await backend.load()).toEqual(expect.arrayContaining([before, after]));
        } finally {
            await backend.close();
            await fs.rm(dataDir, { recursive: true, force: true });
        }
    });
});

describe('isStorageError', () => {
    it('recognises SQLite failing, and nothing else', () => {
        const busy = Object.assign(new Error('database is locked'), {
            name: 'SqliteError',
            code: 'SQLITE_BUSY',
        });
        const full = Object.assign(new Error('disk full'), { code: 'SQLITE_FULL' });

        expect(isStorageError(busy)).toBe(true);
        expect(isStorageError(full)).toBe(true);
        expect(isStorageError(new TypeError('a bug'))).toBe(false);
        expect(isStorageError({ name: 'SqliteError' })).toBe(false);
    });
});

describe('a record another holder of the owner key rewrites', () => {
    const peerWrite = (
        backend: EvoluWardBackend,
        stored: StoredLink,
        values: Record<string, unknown>,
    ) =>
        new Promise<void>(resolve => {
            const { evolu } = backend as unknown as {
                evolu: {
                    update: (
                        table: string,
                        row: Record<string, unknown>,
                        options: { onSuccess: () => void },
                    ) => unknown;
                };
            };
            evolu.update(
                'wardLink',
                { id: createIdFromString(linkId(stored)), ...values },
                { onSuccess: resolve },
            );
        });

    it.each([
        ['given another body', { body: JSON.stringify({ ...link(1), changes: [] }) }],
        ['marked deleted', { isDeleted: 1 }],
        ['moved to another wallet', { wardId: toHex(randomBytes(32)) }],
    ])('still offers what it held when %s', async (_what, values) => {
        const backend = await EvoluWardBackend.open({
            wardId: randomBytes(32),
            wardOwnerSecret: toHex(randomBytes(32)),
            dataDir: null,
        });
        try {
            const genuine = link(1);
            await backend.append(genuine);

            await peerWrite(backend, genuine, values);

            expect(await backend.load()).toEqual(expect.arrayContaining([genuine]));
        } finally {
            await backend.close();
        }
    });
});

describe('bodiesFromHistory', () => {
    const entry = (id: string, column: string, value: unknown) => ({
        table: 'wardLink',
        id: Uint8Array.from(Buffer.from(id, 'hex')),
        column,
        value,
    });

    it("offers every body of a record that was ever this wallet's, once each, oldest first", () => {
        const entries = [
            entry('01', 'wardId', 'ours'),
            entry('01', 'body', 'a'),
            entry('01', 'body', 'b'),
            entry('01', 'wardId', 'theirs'),
            entry('01', 'body', 'a'),
            entry('02', 'wardId', 'theirs'),
            entry('02', 'body', 'c'),
            { ...entry('03', 'body', 'd'), table: 'wardAttestation' },
            entry('03', 'wardId', 'ours'),
        ];

        expect(bodiesFromHistory(entries, 'wardLink', 'ours')).toEqual(['a', 'b']);
        expect(bodiesFromHistory(entries, 'wardLink', 'theirs')).toEqual(['a', 'b', 'c']);
    });
});
