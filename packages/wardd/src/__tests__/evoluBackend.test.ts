/**
 * The Evolu backend for real (in-memory SQLite): a link round-trips whole, the same link stored
 * twice is one row, and the WARD owner is its own -- not Suite's, and not another wallet's.
 */
import { createIdFromString } from '@evolu/common';
import { randomBytes } from '@noble/hashes/utils.js';
import { promises as fs } from 'fs';
import { DatabaseSync } from 'node:sqlite';
import os from 'os';
import path from 'path';

import { toHex, wardOwnerId } from '@trezor/ward-core';

import { type StoredAttestation, type StoredLink, linkId } from '../backend';
import {
    AppendFailed,
    type ErrorStore,
    EvoluWardBackend,
    RecoveringWardBackend,
    type ReopenableBackend,
    bodiesFromHistory,
    isStorageError,
    markEvoluStoresFailed,
    relayErrorOf,
    settled,
    wardOwner,
} from '../evoluBackend';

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
            } finally {
                await backend.close();
            }
            const files = await fs.readdir(dataDir);
            const file = files.find(name => name.endsWith('.db') || name.endsWith('.sqlite'));
            expect(file).toBeDefined();
            const db = new DatabaseSync(path.join(dataDir, file!), { readOnly: true });
            try {
                const row = db
                    .prepare(
                        `select count(*) as copies from evolu_history
                        where "table" = 'wardLink' and "column" = 'body'`,
                    )
                    .get();
                expect(row).toEqual({ copies: 3 });
            } finally {
                db.close();
            }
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

/** A stand-in for Evolu's shared error store. */
const errorStore = () => {
    let value: unknown = null;
    const listeners = new Set<() => void>();
    const store: ErrorStore & { set(v: unknown): void; listeners: number } = {
        get: () => value,
        subscribe: listener => {
            listeners.add(listener);

            return () => listeners.delete(listener);
        },
        set: v => {
            value = v;
            listeners.forEach(l => l());
        },
        get listeners() {
            return listeners.size;
        },
    };

    return store;
};

describe('settled: an append that always settles', () => {
    it('resolves when the write completes, and stops listening', async () => {
        const errors = errorStore();
        await expect(
            settled(done => setTimeout(done, 5), { errors, timeoutMs: 1000 }),
        ).resolves.toBe(undefined);
        expect(errors.listeners).toBe(0);
    });

    it('rejects when Evolu reports an error while the write is pending', async () => {
        const errors = errorStore();
        const pending = settled(() => {}, { errors, timeoutMs: 1000 });
        errors.set({ type: 'SqliteError' });
        await expect(pending).rejects.toBeInstanceOf(AppendFailed);
        expect(errors.listeners).toBe(0);
    });

    it('does not fail a write over what the relay reports, typed or logged', async () => {
        const errors = errorStore();
        const pending = settled(done => setTimeout(done, 20), { errors, timeoutMs: 1000 });
        errors.set({ type: 'ProtocolQuotaError', ownerId: 'o' });
        errors.set({ type: 'UnknownError', error: [{ type: 'ProtocolQuotaError', ownerId: 'o' }] });
        await expect(pending).resolves.toBe(undefined);
    });

    it('ignores an error that was already there before the write began', async () => {
        const errors = errorStore();
        errors.set({ type: 'Old' });
        const pending = settled(done => setTimeout(done, 5), { errors, timeoutMs: 1000 });
        errors.set(errors.get()); // the same error, re-announced
        await expect(pending).resolves.toBe(undefined);
    });

    it('rejects a write that never settles, after the timeout', async () => {
        await expect(settled(() => {}, { errors: errorStore(), timeoutMs: 20 })).rejects.toThrow(
            'did not settle within 20 ms',
        );
    });

    it('rejects when starting the write throws, and a late completion changes nothing', async () => {
        await expect(
            settled(
                () => {
                    throw new Error('boom');
                },
                { errors: errorStore(), timeoutMs: 1000 },
            ),
        ).rejects.toThrow('boom');
        let late: () => void = () => {};
        const pending = settled(done => (late = done), { errors: errorStore(), timeoutMs: 10 });
        await expect(pending).rejects.toBeInstanceOf(AppendFailed);
        expect(() => late()).not.toThrow();
    });
});

describe('EvoluWardBackend.append when Evolu never completes', () => {
    it('rejects instead of hanging', async () => {
        const backend = await EvoluWardBackend.open({
            wardId: randomBytes(32),
            wardOwnerSecret: toHex(randomBytes(32)),
            dataDir: null,
            appendTimeoutMs: 50,
        });
        try {
            // a mutation whose onComplete never fires -- what a failed transaction looks like
            (backend as unknown as { evolu: { upsert: () => unknown } }).evolu.upsert = () => ({});
            await expect(backend.append(link(1))).rejects.toBeInstanceOf(AppendFailed);
        } finally {
            await backend.close();
        }
    });
});

describe('relayErrorOf: what the relay reported, however Evolu passes it on', () => {
    it('finds a typed protocol error', () => {
        expect(relayErrorOf({ type: 'ProtocolQuotaError', ownerId: 'o' })).toEqual({
            type: 'ProtocolQuotaError',
            ownerId: 'o',
        });
    });

    it('finds one inside a logged error', () => {
        expect(
            relayErrorOf({ type: 'UnknownError', error: ['sync', { type: 'ProtocolSyncError' }] }),
        ).toEqual({ type: 'ProtocolSyncError' });
    });

    it('is null for a local failure', () => {
        expect(relayErrorOf({ type: 'SqliteError' })).toBe(null);
        expect(relayErrorOf({ type: 'UnknownError', error: [{ type: 'SqliteError' }] })).toBe(null);
        expect(relayErrorOf(null)).toBe(null);
    });
});

describe('EvoluWardBackend.append when Evolu reports an error that is not about this write', () => {
    it('resolves once the row is stored: the error store is shared by every wallet', async () => {
        const backend = await EvoluWardBackend.open({
            wardId: randomBytes(32),
            wardOwnerSecret: toHex(randomBytes(32)),
            dataDir: null,
        });
        try {
            const internals = backend as unknown as {
                errors: ErrorStore;
                evolu: { upsert: (...args: unknown[]) => unknown };
            };
            const shared = errorStore();
            internals.errors = shared;
            const upsert = internals.evolu.upsert.bind(internals.evolu);
            internals.evolu.upsert = (...args: unknown[]) => {
                const done = upsert(...args);
                // Another wallet's failure, announced while this write is under way.
                shared.set({ type: 'TimestampDriftError' });

                return done;
            };
            const one = link(1);

            await expect(backend.append(one)).resolves.toBe(undefined);
            expect(await backend.load()).toEqual([one]);
        } finally {
            await backend.close();
        }
    });
});

describe('RecoveringWardBackend', () => {
    /** A stand-in store whose appends follow `outcomes`, one per call. */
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
    /** Writes `values` to the record of `stored` through Evolu, as a peer's host would. */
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
                        options: { onComplete: () => void },
                    ) => unknown;
                };
            };
            evolu.update(
                'wardLink',
                { id: createIdFromString(linkId(stored)), ...values },
                { onComplete: resolve },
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
