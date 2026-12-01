/**
 * The host side of WARD for ONE wallet (wardd keeps one per `wardId`): its replica, and the
 * conversations that keep the device in step with it. A port of what `trezorlib.ward`'s callers do,
 * in the order the firmware requires.
 *
 * WITHOUT A WARD MANAGER (the MVP): the replica's head is the highest head its rows build, a
 * write is stored with the device's step signature as its only authority, and a sync is a
 * catch-up the device verifies and persists.
 *
 * THE REPLICA IS REBUILT ON EVERY CALL from the backend. Rows another host replicates in are then
 * simply there, and there is no cached tree to go stale; the cost is a replay, which is cheap at
 * the sizes a wallet holds.
 *
 * ONE CALL AT A TIME per wallet: a conversation reads the replica, the device answers against it,
 * and a write lands on top of it -- interleaving two would serve one a tree the other just moved.
 */
import {
    type RelayErrorCode,
    type RelayMessage,
    TAG_STEP,
    type WardEntryRequestJson,
    type WardResultJson,
    type WardTrie,
    applyResult as applyToTrie,
    leafFromWire,
    leafIsDelete,
    serveChain,
    serveEntry,
    toBytes,
    toHex,
    verifyWmSig,
} from '@trezor/ward-core';

import { type StoredLink, type WardBackend, bytesOrNull, hexOrNull, isStoredLink } from './backend';
import { type Replica, materialize } from './replica';

/** Send one message to the device on the client's session; resolves to its answer. */
export type Device = (message: RelayMessage) => Promise<RelayMessage>;

export class RelayFailure extends Error {
    constructor(
        readonly code: RelayErrorCode,
        message: string,
    ) {
        super(message);
        this.name = 'RelayFailure';
    }
}

type Json = Record<string, any>;

export const expectReply = (reply: RelayMessage, ...names: string[]): Json => {
    if (reply.name === 'Failure') {
        throw new RelayFailure(
            'device_failure',
            String((reply.message as Json).message ?? 'the device refused'),
        );
    }
    if (!names.includes(reply.name)) {
        throw new RelayFailure('device_failure', `unexpected ${reply.name}; wanted ${names}`);
    }

    return reply.message;
};

/** Bytes to the wire, leaving the field out when it is absent -- never `null`. */
const opt = (key: string, v: Uint8Array | null | undefined): Json =>
    v?.length ? { [key]: toHex(v) } : {};

export interface HostSyncResult {
    counter: number;
    root: string | null;
    how: 'catchUp';
}

export interface HostFlushResult {
    counter: number;
    root: string | null;
    published: number;
    remaining: number;
}

/** A guard against a device that keeps offering changes without its queue shrinking. */
const MAX_FLUSH_ROUNDS = 1000;

export class WardHost {
    private queue: Promise<unknown> = Promise.resolve();

    constructor(
        readonly wardId: Uint8Array,
        private readonly backend: WardBackend,
        /** narrate replica rebuilds (`--verbose`) */
        private readonly log?: (line: string) => void,
    ) {}

    /** What the last narrated rebuild was built from, so an unchanged replica is not retold. */
    private rebuilt = '';

    /** Run `fn` with this wallet to itself. */
    exclusive<T>(fn: () => Promise<T>): Promise<T> {
        const run = this.queue.then(fn, fn);
        this.queue = run.catch(() => {});

        return run;
    }

    /**
     * The stored rows this host may build from. Nothing vouches for a row but the device's own
     * TAG_STEP signature over exactly its step, so a row without one is left out -- otherwise any
     * row that builds, written by anyone holding the owner key, would take the head (a step to
     * counter 0xffffffff blocks every later write for good). `applyInner` checks the same signature
     * before it stores a row; this checks the rows other hosts stored.
     */
    private async rows(): Promise<StoredLink[]> {
        return this.trusted(await this.backend.load());
    }

    private trusted(rows: StoredLink[]): StoredLink[] {
        return rows.filter(
            row =>
                isStoredLink(row) &&
                !!row.wmSig &&
                verifyWmSig(
                    this.wardId,
                    row.fromCounter,
                    bytesOrNull(row.fromRoot),
                    row.toCounter,
                    bytesOrNull(row.toRoot),
                    toBytes(row.wmSig),
                    TAG_STEP,
                ),
        );
    }

    async replica(): Promise<Replica> {
        const stored = await this.backend.load();
        const links = this.trusted(stored);
        // the replica is rebuilt on every call; narrate it only when what it is built from changed
        const from = `${links.length}`;
        const narrate = this.log && from !== this.rebuilt;
        this.rebuilt = from;

        const built = materialize(links, null, narrate ? this.log : undefined);

        // rows left out for want of the device's signature count as corrupt, as rows that do not
        // build do: `status` says how many stored rows this host does not use
        return { ...built, corrupt: built.corrupt + stored.length - links.length };
    }

    status() {
        return this.exclusive(async () => {
            const { head, behind, corrupt } = await this.replica();

            return {
                counter: head.counter,
                root: hexOrNull(head.root),
                behind,
                // stored rows left out of the replica because they do not reproduce their root
                corrupt,
                // whether the records reach other hosts; absent for a store without a relay
                ...(this.backend.replication
                    ? { replication: await this.backend.replication() }
                    : {}),
            };
        });
    }

    /** Answer one pull for a caller that drives the device itself (Connect's `wardProvider`). */
    serveEntry(request: WardEntryRequestJson, staged: readonly [string, string][] = []) {
        return this.exclusive(async () => {
            const { trie } = await this.replica();

            return serveEntry(
                trie,
                request,
                staged.map(([k, c]) => [toBytes(k), toBytes(c)] as [Uint8Array, Uint8Array]),
            );
        });
    }

    applyResult(result: WardResultJson) {
        return this.exclusive(() => this.applyInner(result));
    }

    sync(device: Device) {
        return this.exclusive(() => this.syncInner(device));
    }

    /**
     * Walk the device up to the replica's head. The device proves the chain back to its stored
     * head and persists the new one; a head that does not descend from it is refused, and the
     * device stays where it was.
     */
    catchUp(device: Device) {
        return this.exclusive(() => this.catchUpInner(device));
    }

    private async catchUpInner(device: Device) {
        const { trie, head } = await this.replica();
        const ack = expectReply(
            await this.answerChain(
                device,
                trie,
                await device({
                    name: 'WardCatchUp',
                    message: { to_counter: head.counter, ...opt('to_root', head.root) },
                }),
            ),
            'WardCatchUpAck',
        );

        return {
            counter: ack.counter ?? head.counter,
            root: hexOrNull(head.root),
            replicaCounter: head.counter,
            reverts: ack.reverts_crossed ?? 0,
            persisted: ack.persisted ?? false,
        };
    }

    flush(device: Device, opts: { maxBatch?: number } = {}) {
        return this.exclusive(() => this.flushInner(device, opts));
    }

    /**
     * Store a confirmed transition. The device mints no WM authorisation here, only its TAG_STEP
     * signature, and the row becomes the replica's head because it builds the highest one. Two
     * hosts storing at one counter fork the chain, and nothing short of a WM picks between them.
     */
    private async applyInner(result: WardResultJson) {
        const { trie, head } = await this.replica();
        if (!result.auth_commit) {
            applyToTrie(trie, result); // refuses a "no change" the replica contradicts

            return { counter: head.counter, root: hexOrNull(head.root), published: false };
        }
        // MINTED ON THIS HEAD, OR NOT AT ALL. A single-leaf result does not name its `from` state,
        // so applying it to whatever head the replica is at now would build a tree the device never
        // built. The counter must follow on from the head, and the device's TAG_STEP signature --
        // which covers both ends -- must verify over exactly this step: it is all that stops anyone
        // holding this wardd's token from storing a step no device of this wallet made.
        const fromCounter = result.leaves?.length ? result.from_counter : (result.counter ?? 0) - 1;
        if (fromCounter !== head.counter || !result.wm_sig) {
            throw new RelayFailure(
                'wm_conflict',
                `this result was minted against counter ${fromCounter}; the head is at ` +
                    `${head.counter}. Sync and flush again`,
            );
        }
        applyToTrie(trie, result);
        const toRoot = trie.root();
        const step = [this.wardId, head.counter, head.root, result.counter!, toRoot] as const;
        if (!verifyWmSig(...step, toBytes(result.wm_sig), TAG_STEP)) {
            throw new RelayFailure(
                'bad_request',
                "this step is not signed by this wallet's device; it is not stored",
            );
        }
        const changes = result.leaves?.length
            ? result.leaves.map(leaf => ({
                  entryKey: leaf.entry_key ?? '',
                  leaf: leafIsDelete(leafFromWire(leaf)) ? null : leafFromWire(leaf),
              }))
            : [
                  {
                      entryKey: result.entry_key ?? '',
                      leaf: leafIsDelete(leafFromWire(result)) ? null : leafFromWire(result),
                  },
              ];
        const link: StoredLink = {
            fromCounter: head.counter,
            fromRoot: hexOrNull(head.root),
            toCounter: result.counter!,
            toRoot: hexOrNull(toRoot),
            authCommit: result.auth_commit,
            operation: 'commit',
            wmSig: result.wm_sig ?? null,
            changes,
        };
        await this.backend.append(link);

        return { counter: link.toCounter, root: link.toRoot, published: true };
    }

    /** The stored rows, as the replica is built from them. */
    storedLinks() {
        return this.rows();
    }

    /** Answer the device's `WardChainRequest`s from `trie` until it sends something else. */
    async answerChain(device: Device, trie: WardTrie, reply: RelayMessage) {
        while (reply.name === 'WardChainRequest') {
            const req = reply.message as Json;
            const links = serveChain(trie, req.to_counter ?? 0, req.to_root ?? null);
            reply = await device({ name: 'WardChainLinkAck', message: { links } });
        }

        return reply;
    }

    /**
     * A sync is a catch-up to the replica's head, which the device persists: genesis on first use,
     * and after every write this host has stored.
     */
    private async syncInner(device: Device): Promise<HostSyncResult> {
        const r = await this.catchUpInner(device);

        return { counter: r.counter, root: r.root, how: 'catchUp' };
    }

    /**
     * Drain the device's offline queue. Each round publishes one transition -- a single change, or
     * up to `maxBatch` folded into one -- and then syncs, because the device's head moves only when
     * it adopts the stored step, and the next change derives against that head.
     */
    private async flushInner(
        device: Device,
        opts: { maxBatch?: number },
    ): Promise<HostFlushResult> {
        const maxBatch = opts.maxBatch ?? 1;
        let synced = await this.syncInner(device);
        let published = 0;
        let remaining = 0;
        for (let round = 0; round < MAX_FLUSH_ROUNDS; round++) {
            const { trie } = await this.replica();
            let reply = await device({
                name: 'WardFlushQueue',
                message: maxBatch > 1 ? { max_batch: maxBatch } : {},
            });
            // CUMULATIVE: every change folded so far, so each proof is against the running root
            const staged: [Uint8Array, Uint8Array][] = [];
            while (reply.name === 'WardEntryRequest') {
                const req = reply.message as WardEntryRequestJson;
                if (req.staged?.entry_key && req.staged.commit) {
                    staged.push([toBytes(req.staged.entry_key), toBytes(req.staged.commit)]);
                }
                reply = await device({
                    name: 'WardEntryAck',
                    message: serveEntry(trie, req, staged) as unknown as Json,
                });
            }
            if (reply.name === 'WardFlushQueueApplied') {
                throw new RelayFailure(
                    'bad_request',
                    'this is a service build: the device publishes to the WARD service itself',
                );
            }
            const res = expectReply(reply, 'WardFlushQueueAck') as WardResultJson & {
                remaining?: number;
            };
            remaining = res.remaining ?? 0;
            if (!res.entry_key && !res.leaves?.length) break; // the queue was empty
            await this.applyInner(res);
            published++;
            synced = await this.syncInner(device);
            if (!remaining) break;
        }

        return { counter: synced.counter, root: synced.root, published, remaining };
    }
}
