// The link log lives in wardd's own Evolu instance, owned by a SLIP-21 child of the wallet's Evolu
// node, so WARD rows share neither Suite's schema nor its owner.
import {
    AppName,
    type AppOwner,
    type CreateSqliteDriver,
    type CreateWebSocket,
    type Evolu,
    String as EvoluString,
    NonNegativeInt,
    type Owner,
    OwnerEncryptionKey,
    OwnerIdBytes,
    OwnerSecret,
    OwnerWriteKey,
    type ReadonlyStore,
    RelayUrl,
    createBroadcastChannel,
    createConsole,
    createConsoleStoreOutput,
    createIdFromString,
    createMessageChannel,
    createMessagePort,
    createOwnerWebSocketTransport,
    createQueryBuilder,
    createRun,
    createSharedWorker,
    createSlip21,
    createWebSocket,
    createWorker,
    getOrThrow,
    id,
    ok,
    ownerIdBytesToOwnerId,
    ownerSecretToMnemonic,
    testCreateLockManager,
} from '@evolu/common';
import {
    type CreateDbWorker,
    type DbWorkerInit,
    type OwnerId,
    type OwnerSyncStatus,
    type SharedWorkerInput,
    type SharedWorkerOutput,
    type SyncState,
    createEvolu,
    createEvoluDeps,
    initSharedWorker,
    startDbWorker,
    syncStateToOwnerSyncStatus,
} from '@evolu/common/local-first';
import { installPolyfills } from '@evolu/common/polyfills';
import { createNodeJsSqliteDriver } from '@evolu/nodejs';
import path from 'path';
import { WebSocket } from 'ws';

import { askOwnerStorage, toBytes, toHex } from '@trezor/ward-core';

import {
    type OpenWardBackend,
    type StoredAttestation,
    type StoredLink,
    type WardBackend,
    attestationId,
    isStoredLink,
    linkId,
} from './backend';
import { httpFetch } from './http';
import { RelayLink, type ReplicationStatus } from './replication';

/** The Evolu owner for a WARD secret, derived the way Suite derives its own from a Trezor node. */
export const wardOwner = (secretBytes: Uint8Array): AppOwner => {
    const secret = getOrThrow(OwnerSecret.fromUnknown(secretBytes));
    const owner: Owner = {
        id: ownerIdBytesToOwnerId(
            getOrThrow(
                OwnerIdBytes.fromUnknown(createSlip21(secret, ['OwnerIdBytes']).slice(0, 16)),
            ),
        ),
        encryptionKey: getOrThrow(
            OwnerEncryptionKey.fromUnknown(createSlip21(secret, ['OwnerEncryptionKey'])),
        ),
        writeKey: getOrThrow(
            OwnerWriteKey.fromUnknown(createSlip21(secret, ['OwnerWriteKey']).slice(0, 16)),
        ),
    };

    return { type: 'AppOwner', mnemonic: ownerSecretToMnemonic(secret), ...owner };
};

const WardLinkId = id('WardLinkId');
const WardAttestationId = id('WardAttestationId');

/** One row per transition, and one cached proof per WM head occurrence. */
export const WardSchema = {
    wardLink: {
        id: WardLinkId,
        wardId: EvoluString,
        toCounter: NonNegativeInt,
        body: EvoluString,
    },
    wardAttestation: {
        id: WardAttestationId,
        wardId: EvoluString,
        toCounter: NonNegativeInt,
        body: EvoluString,
    },
};

const createQuery = createQueryBuilder(WardSchema);

/** A value Evolu's history holds for one column of one record: `table`, `id`, `column`, `value`. */
export type HistoryEntry = Readonly<Record<string, unknown>>;

/**
 * The distinct bodies ever written to records of `table` that were ever assigned to `wardId`, in
 * the order of `entries`. A later write moving a record to another wallet does not drop it.
 */
export const bodiesFromHistory = (
    entries: readonly HistoryEntry[],
    table: string,
    wardId: string,
): string[] => {
    const records = new Map<string, { isOurs: boolean; bodies: Set<string> }>();
    for (const entry of entries) {
        if (entry.table !== table) continue;
        const key = entry.id instanceof Uint8Array ? toHex(entry.id) : String(entry.id);
        let record = records.get(key);
        if (!record) {
            record = { isOurs: false, bodies: new Set() };
            records.set(key, record);
        }
        if (entry.column === 'wardId' && entry.value === wardId) record.isOurs = true;
        if (entry.column === 'body' && typeof entry.value === 'string') {
            record.bodies.add(entry.value);
        }
    }

    return [...records.values()].filter(record => record.isOurs).flatMap(r => [...r.bodies]);
};

// Evolu's Node platform deps, with the SQLite files under `dataDir` (null: in memory).
const createNodeRun = (dataDir: string | null) => {
    // Evolu relies on Map.getOrInsertComputed and friends, which Node does not ship yet.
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
    // `options` carries the owner's key, so the database is encrypted at rest.
    const createSqliteDriver: CreateSqliteDriver = (name, options) =>
        dataDir === null
            ? createNodeJsSqliteDriver(name, { mode: 'memory' })
            : createNodeJsSqliteDriver(path.join(dataDir, name) as typeof name, options);
    const dbWorkerRun = createRun({
        console,
        consoleStoreOutputEntry: consoleStoreOutput.entry,
        createBroadcastChannel,
        createMessagePort,
        lockManager,
        createSqliteDriver,
        // wardd never deletes a wallet's database: its records are the wallet's history.
        deleteDatabaseFiles: () => () => ok(),
    });
    const createDbWorker: CreateDbWorker = () =>
        createWorker<DbWorkerInit>(self => {
            dbWorkerRun(startDbWorker(self));
        });
    const sharedWorker = createSharedWorker<SharedWorkerInput, SharedWorkerOutput>(self => {
        sharedWorkerRun(initSharedWorker(self));
    });
    // The main side needs its own console: it logs what the workers' console forwards to it, so a
    // shared one would forward each error back to itself forever.
    const evoluDeps = createEvoluDeps({
        console: createConsole({ output: createConsoleStoreOutput() }),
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
    // Workers last: the database worker holds the SQLite file until its run ends, and a reopened
    // store needs it released.
    const dispose = async () => {
        await run[Symbol.asyncDispose]();
        await sharedWorkerRun[Symbol.asyncDispose]();
        await dbWorkerRun[Symbol.asyncDispose]();
    };

    return { run, syncState: evoluDeps.syncState, dispose };
};

export class AppendFailed extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'AppendFailed';
    }
}

/**
 * Runs a write that always settles: it resolves on `done`, rejects on `fail` or after `timeoutMs`,
 * so a stuck Evolu write cannot hold the wallet's lock for good.
 */
export const settled = (
    start: (done: () => void, fail: (reason: string) => void) => void,
    opts: { timeoutMs: number },
): Promise<void> =>
    new Promise<void>((resolve, reject) => {
        let isFinished = false;
        const held: { timer?: ReturnType<typeof setTimeout> } = {};
        const finish = (error?: Error) => {
            if (isFinished) return;
            isFinished = true;
            clearTimeout(held.timer);
            if (error) reject(error);
            else resolve();
        };
        held.timer = setTimeout(
            () => finish(new AppendFailed(`the write did not settle within ${opts.timeoutMs} ms`)),
            opts.timeoutMs,
        );
        try {
            start(
                () => finish(),
                reason => finish(new AppendFailed(`Evolu could not store the write: ${reason}`)),
            );
        } catch (e) {
            finish(e instanceof Error ? e : new AppendFailed(String(e)));
        }
    });

/**
 * Reports changes in one owner's sync state to `link`: the connection opening and closing, the
 * relay reconciling what was sent, and a refusal for lack of storage.
 */
export const watchSyncState = (
    syncState: ReadonlyStore<SyncState | null>,
    ownerId: OwnerId,
    link: Pick<RelayLink, 'opened' | 'disconnected' | 'answered' | 'refusedForQuota'>,
): (() => void) => {
    let wasOpen = false;
    let previous: OwnerSyncStatus | undefined;
    const report = () => {
        const state = syncState.get();
        const isOpen = (state?.transports ?? []).some(t => t.connection.type === 'Open');
        if (isOpen && !wasOpen) link.opened();
        if (!isOpen && wasOpen) link.disconnected();
        wasOpen = isOpen;
        // Each wallet has its own Evolu, so the owner is in exactly one tenant.
        const tenant = state?.tenants.find(
            t => t.type === 'Active' && t.owners.some(o => o.ownerId === ownerId),
        );
        if (!tenant) return;
        const status = syncStateToOwnerSyncStatus(state, tenant.name, ownerId);
        if (status === previous) return;
        previous = status;
        if (status.type === 'Synced') link.answered();
        if (status.type === 'Error' && status.error.type === 'ProtocolQuotaError') {
            link.refusedForQuota(status.error.at);
        }
    };
    report();

    return syncState.subscribe(report);
};

export interface EvoluBackendOptions {
    wardId: Uint8Array;
    wardOwnerSecret: string;
    /** Where the SQLite file lives; null keeps it in memory. */
    dataDir: string | null;
    /** Without a relay the replica stays local. */
    relayUrl?: string;
    /** The Quota Manager holding the owner's storage, to explain why records do not leave. */
    quotaManagerUrl?: string;
    appendTimeoutMs?: number;
}

const DEFAULT_APPEND_TIMEOUT_MS = 30_000;

/**
 * A row's relay cost beyond its body: the encrypted messages of its other columns and their
 * timestamps, measured against the relay's own count and rounded up.
 */
export const RECORD_OVERHEAD_BYTES = 256;

export class EvoluWardBackend implements WardBackend {
    private readonly pending = new Map<string, { body: string; done: Promise<void> }>();

    private constructor(
        private readonly evolu: Evolu<typeof WardSchema>,
        private readonly wardId: string,
        private readonly query: ReturnType<typeof createQuery>,
        private readonly attestationQuery: ReturnType<typeof createQuery>,
        private readonly historyQuery: ReturnType<typeof createQuery>,
        private readonly unsubscribe: () => void,
        private readonly dispose: () => Promise<void>,
        private readonly appendTimeoutMs: number,
        private readonly relay: RelayLink,
        private readonly stopSync: () => void,
    ) {}

    static async open(opts: EvoluBackendOptions): Promise<EvoluWardBackend> {
        const owner = wardOwner(toBytes(opts.wardOwnerSecret));
        // Set once Evolu is open; the link calls them only after that.
        let storedBytes = () => 0;
        let startSync = () => {};
        let resync = () => {};
        const { quotaManagerUrl } = opts;
        const link = new RelayLink({
            ownerId: owner.id,
            hasRelay: !!opts.relayUrl,
            askLimit: quotaManagerUrl
                ? () => askOwnerStorage({ quotaManagerUrl, fetch: httpFetch }, owner.id)
                : undefined,
            start: () => startSync(),
            resync: () => resync(),
            storedBytes: () => storedBytes(),
        });
        const { run, syncState, dispose } = createNodeRun(opts.dataDir);
        const appName = AppName.orThrow(`trezor-ward-${owner.id.replaceAll('_', '-')}`);
        // No transport yet: the owner syncs through `useOwner` once the link starts it.
        const evolu = getOrThrow(
            await run(
                createEvolu(WardSchema, {
                    appName,
                    transports: [],
                    appOwner: owner,
                }),
            ),
        );
        const unsubscribeSync = watchSyncState(syncState, owner.id, link);
        const wardId = toHex(opts.wardId);
        const query = createQuery(db =>
            db.selectFrom('wardLink').selectAll().where('wardId', '=', wardId),
        );
        const attestationQuery = createQuery(db =>
            db.selectFrom('wardAttestation').selectAll().where('wardId', '=', wardId),
        );
        // `load` reads the history, not the current rows: Evolu keeps only each column's last value
        // and soft-deletes rows, so any owner-key holder could replace, delete or move a record.
        const historyQuery = createQuery(db =>
            db
                .selectFrom('evolu_history')
                .select(['table', 'id', 'column', 'value'])
                .where('table', 'in', ['wardLink', 'wardAttestation'])
                .where('column', 'in', ['body', 'wardId'])
                .orderBy('timestamp'),
        );
        // Subscribed so replicated rows reach `getQueryRows` without a reload, and a local append's
        // rows are there by the time its `onSuccess` fires.
        const unsubscribeLinks = evolu.subscribeQuery(query)(() => {});
        const unsubscribeAttestations = evolu.subscribeQuery(attestationQuery)(() => {});
        const unsubscribeHistory = evolu.subscribeQuery(historyQuery)(() => {});
        await evolu.loadQuery(query);
        await evolu.loadQuery(attestationQuery);
        await evolu.loadQuery(historyQuery);
        storedBytes = () =>
            [...evolu.getQueryRows(query), ...evolu.getQueryRows(attestationQuery)].reduce(
                (sum, row) =>
                    sum +
                    (typeof row.body === 'string' ? row.body.length : 0) +
                    RECORD_OVERHEAD_BYTES,
                0,
            );
        let stopSync = () => {};
        if (opts.relayUrl) {
            const transport = createOwnerWebSocketTransport({
                // Evolu takes the relay as a WebSocket URL; Suite names it by http(s).
                // Evolu takes only the canonical form, as `new URL` writes it.
                url: RelayUrl.orThrow(new URL(opts.relayUrl.replace(/^http/, 'ws')).href),
                ownerId: owner.id,
            });
            startSync = () => {
                stopSync = evolu.useOwner(owner, { transports: [transport] });
            };
            resync = () => evolu.requestSync(owner.id);
        }
        link.begin();

        return new EvoluWardBackend(
            evolu,
            wardId,
            query,
            attestationQuery,
            historyQuery,
            () => {
                unsubscribeLinks();
                unsubscribeAttestations();
                unsubscribeHistory();
                unsubscribeSync();
            },
            dispose,
            opts.appendTimeoutMs ?? DEFAULT_APPEND_TIMEOUT_MS,
            link,
            () => stopSync(),
        );
    }

    private bodies(table: 'wardLink' | 'wardAttestation'): unknown[] {
        return bodiesFromHistory(
            this.evolu.getQueryRows(this.historyQuery),
            table,
            this.wardId,
        ).flatMap(body => {
            try {
                return [JSON.parse(body) as unknown];
            } catch {
                return [];
            }
        });
    }

    /**
     * Every link this wallet's records ever held, even if later rewritten, deleted or moved;
     * `materialize` chooses among them.
     */
    load(): Promise<StoredLink[]> {
        return Promise.resolve(this.bodies('wardLink').filter(isStoredLink));
    }

    append(link: StoredLink): Promise<void> {
        return this.appendRow('wardLink', linkId(link), link.toCounter, JSON.stringify(link));
    }

    /** Every attestation this wallet's records ever held; see `load`. Each is verified where it
     * is used. */
    loadAttestations(): Promise<StoredAttestation[]> {
        return Promise.resolve(
            this.bodies('wardAttestation').filter(
                (body): body is StoredAttestation => typeof body === 'object' && body !== null,
            ),
        );
    }

    appendAttestation(attestation: StoredAttestation): Promise<void> {
        return this.appendRow(
            'wardAttestation',
            attestationId(attestation),
            attestation.toCounter,
            JSON.stringify(attestation),
        );
    }

    private appendRow(
        table: 'wardLink' | 'wardAttestation',
        rowKey: string,
        toCounter: number,
        body: string,
    ): Promise<void> {
        const rowId =
            table === 'wardLink'
                ? createIdFromString<'WardLinkId'>(rowKey)
                : createIdFromString<'WardAttestationId'>(rowKey);
        const key = `${table}/${rowId}`;
        const previous = this.pending.get(key);
        if (previous?.body === body) return previous.done;

        const write = () => {
            const query = table === 'wardLink' ? this.query : this.attestationQuery;
            const heldRow = () => this.evolu.getQueryRows(query).find(row => row.id === rowId);
            const isStored = () => {
                const row = heldRow();

                return !!row && !row.isDeleted && row.toCounter === toCounter && row.body === body;
            };
            // Every upsert adds history, so an identical row is not written again; a differing one
            // is, which repairs a damaged row.
            if (isStored()) return Promise.resolve();
            const held = heldRow();

            return settled(
                (done, fail) => {
                    // Counted before Evolu sends it, so a refusal that follows finds it.
                    this.relay.stored(key);
                    this.evolu.upsert(
                        table,
                        {
                            id: rowId,
                            wardId: this.wardId,
                            toCounter: getOrThrow(NonNegativeInt.fromUnknown(toCounter)),
                            body,
                            ...(held?.isDeleted ? { isDeleted: 0 as const } : {}),
                        },
                        {
                            onSuccess: done,
                            onError: error => fail(JSON.stringify(error)),
                        },
                    );
                },
                { timeoutMs: this.appendTimeoutMs },
            ).catch((e: unknown) => {
                // A write that landed but whose answer was lost or late is stored all the same.
                if (e instanceof AppendFailed && isStored()) return;
                throw e;
            });
        };
        const done = (previous?.done ?? Promise.resolve()).then(write, write).finally(() => {
            if (this.pending.get(key)?.done === done) this.pending.delete(key);
        });
        this.pending.set(key, { body, done });

        return done;
    }

    replication(): Promise<ReplicationStatus> {
        return this.relay.status();
    }

    /** Synchronize everything with the relay again, e.g. after the owner got more storage. */
    resync(): void {
        this.relay.resync();
    }

    async close(): Promise<void> {
        this.relay.close();
        this.stopSync();
        this.unsubscribe();
        await this.evolu[Symbol.asyncDispose]();
        await this.dispose();
    }
}

/** What `RecoveringWardBackend` reopens: a backend it can also ask to synchronize again. */
export type ReopenableBackend = WardBackend & { resync?(): void };

const DEFAULT_OPEN_TIMEOUT_MS = 30_000;

/** Every recovering backend open in this process, for `markEvoluStoresFailed`. */
const openStores = new Set<RecoveringWardBackend>();

/**
 * A wallet's store that recovers from a failed write. A failed Evolu mutation leaves the instance's
 * request queue waiting forever, so the store is reopened from its files and the write tried once
 * more. If that fails too, the call fails and the next one reopens again: a clock Evolu refuses as
 * ahead fails writes only until the wall clock passes it.
 */
export class RecoveringWardBackend implements WardBackend {
    private current: Promise<ReopenableBackend>;
    private isFailed = false;

    constructor(
        private readonly open: () => Promise<ReopenableBackend>,
        first: ReopenableBackend,
        /** How long a reopen may take before it counts as failed, and is tried again. */
        private readonly openTimeoutMs = DEFAULT_OPEN_TIMEOUT_MS,
    ) {
        this.current = Promise.resolve(first);
        openStores.add(this);
    }

    /** Opens the store; see `EvoluWardBackend.open`. */
    static async openEvolu(opts: EvoluBackendOptions): Promise<RecoveringWardBackend> {
        const open = () => EvoluWardBackend.open(opts);

        return new RecoveringWardBackend(open, await open());
    }

    /** Reopens the store before its next use: its writes cannot be trusted to settle. */
    markFailed(): void {
        this.isFailed = true;
    }

    private healthy(): Promise<ReopenableBackend> {
        if (this.isFailed) {
            this.isFailed = false;
            const failed = this.current;
            const reopened = failed
                .then(
                    backend => backend.close().catch(() => {}),
                    () => {},
                )
                .then(() => this.reopen());
            // A reopen that fails, or never finishes, is tried again on the next call rather
            // than holding every later call of this wallet.
            reopened.catch(() => this.markFailed());
            this.current = reopened;
        }

        return this.current;
    }

    private reopen(): Promise<ReopenableBackend> {
        return new Promise((resolve, reject) => {
            let isLate = false;
            const timer = setTimeout(() => {
                isLate = true;
                reject(new AppendFailed(`the store did not open within ${this.openTimeoutMs} ms`));
            }, this.openTimeoutMs);
            this.open().then(
                backend => {
                    clearTimeout(timer);
                    // Opened after it was given up on: nothing uses it, so it is closed.
                    if (isLate) backend.close().catch(() => {});
                    else resolve(backend);
                },
                (e: unknown) => {
                    clearTimeout(timer);
                    reject(e);
                },
            );
        });
    }

    private async write(op: (backend: ReopenableBackend) => Promise<void>): Promise<void> {
        try {
            return await op(await this.healthy());
        } catch (e) {
            if (!(e instanceof AppendFailed)) throw e;
            this.markFailed();
        }
        try {
            return await op(await this.healthy());
        } catch (e) {
            if (e instanceof AppendFailed) this.markFailed();
            throw e;
        }
    }

    async load(): Promise<StoredLink[]> {
        return (await this.healthy()).load();
    }

    append(link: StoredLink): Promise<void> {
        return this.write(backend => backend.append(link));
    }

    async loadAttestations(): Promise<StoredAttestation[]> {
        return (await this.healthy()).loadAttestations();
    }

    appendAttestation(attestation: StoredAttestation): Promise<void> {
        return this.write(backend => backend.appendAttestation(attestation));
    }

    async replication(): Promise<ReplicationStatus> {
        const backend = await this.healthy();
        if (!backend.replication) throw new Error('this store has no relay to report on');

        return backend.replication();
    }

    async resync(): Promise<void> {
        (await this.healthy()).resync?.();
    }

    async close(): Promise<void> {
        openStores.delete(this);
        await (await this.current).close();
    }
}

/** Each wallet's store in Evolu, recovering from failed writes: the CLI's `openBackend`. */
export const evoluStores =
    (
        opts: Pick<EvoluBackendOptions, 'dataDir' | 'relayUrl' | 'quotaManagerUrl'>,
    ): OpenWardBackend =>
    ({ wardId, wardOwnerSecret }) =>
        RecoveringWardBackend.openEvolu({ ...opts, wardId, wardOwnerSecret });

/**
 * Whether `error` is SQLite failing under Evolu, e.g. a locked or full disk. Evolu's database
 * worker throws it where no caller can catch it.
 */
export const isStorageError = (error: unknown): error is Error => {
    if (!(error instanceof Error)) return false;
    const { code } = error as NodeJS.ErrnoException;

    return error.name === 'SqliteError' || (typeof code === 'string' && code.startsWith('SQLITE_'));
};

/** Reopens every open store before its next use, after an error no caller could catch. */
export const markEvoluStoresFailed = (): void => {
    for (const store of openStores) store.markFailed();
};
