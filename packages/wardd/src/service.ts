/**
 * wardd itself: one store per wallet, persisted to its backend -- the wallet's own Evolu owner, or
 * memory with `--memory`. Until wardd syncs devices (H5) a store serves the replica rebuilt from the
 * wallet's link log (H3) and stores the transition each write makes.
 */
import { createHash } from 'crypto';

import {
    type RelayErrorCode,
    type RelayMessage,
    type WardEntryRequestJson,
    type WardResultJson,
    applyResult as applyToTrie,
    leafFromWire,
    leafIsDelete,
    serveChain,
    serveEntry,
    toBytes,
    toHex,
} from '@trezor/ward-core';

import {
    InMemoryWardBackend,
    type StoredLink,
    type WardBackend,
    hexOrNull,
    loggingBackend,
} from './backend';
import { EvoluWardBackend } from './evoluBackend';
import { materialize } from './replica';

type Json = Record<string, any>;

/** The client's device, for one conversation: send a message, await its reply. */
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

const HEX32 = /^[\da-f]{64}$/i;

/**
 * One wallet's store: the replica rebuilt from its backend on every call, so rows another host
 * replicates in are simply there. ONE CALL AT A TIME: a write lands on the head it was read at.
 */
export class WardStore {
    private queue: Promise<unknown> = Promise.resolve();

    constructor(private readonly backend: WardBackend) {}

    private exclusive<T>(fn: () => Promise<T>): Promise<T> {
        const run = this.queue.then(fn, fn);
        this.queue = run.catch(() => {});

        return run;
    }

    private async replica() {
        return materialize(await this.backend.load());
    }

    status() {
        return this.exclusive(async () => {
            const { head } = await this.replica();

            return { counter: head.counter, root: hexOrNull(head.root) };
        });
    }

    serveEntry(request: WardEntryRequestJson, staged: readonly [string, string][] = []) {
        return this.exclusive(async () => {
            const { trie } = await this.replica();

            return serveEntry(
                trie,
                request,
                staged.map(([key, commit]) => [toBytes(key), toBytes(commit)] as const),
            );
        });
    }

    /** The recorded transitions ending at a state, newest first: a device's WardChainRequest. */
    serveChain(toCounter: number, toRoot: string | null, limit: number) {
        return this.exclusive(async () => {
            const { trie } = await this.replica();

            return serveChain(trie, toCounter, toRoot, limit);
        });
    }

    /**
     * Store the transition a write made: the device has already adopted the root it produces, so
     * the replica must reach the same tree. A write that does not follow on from the head is one
     * this store did not see the base of, and is refused, as is a write without the `auth_commit`
     * that makes it a link another device can follow.
     */
    applyResult(result: WardResultJson) {
        return this.exclusive(async () => {
            const { trie, head } = await this.replica();
            if (!result.auth_commit || !HEX32.test(result.auth_commit)) {
                throw new RelayFailure('bad_request', 'a write carries its 32-byte auth_commit');
            }
            const batch = !!result.leaves?.length;
            if (!batch && (!result.entry_key || !HEX32.test(result.entry_key))) {
                throw new RelayFailure('bad_request', 'a result names its 32-byte entry_key');
            }
            const fromCounter = batch ? result.from_counter : (result.counter ?? 0) - 1;
            if (fromCounter !== head.counter) {
                throw new RelayFailure(
                    'bad_request',
                    `this write moves the wallet to #${result.counter}, but the store is at #${head.counter}`,
                );
            }
            applyToTrie(trie, result);
            const changes = batch
                ? result.leaves!.map(leaf => ({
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
                toRoot: hexOrNull(trie.root()),
                authCommit: result.auth_commit,
                operation: 'commit',
                wmSig: result.wm_sig ?? null,
                changes,
            };
            await this.backend.append(link);

            return { counter: link.toCounter, root: link.toRoot };
        });
    }
}

export interface WarddOptions {
    /** where SQLite files live; null keeps everything in memory */
    dataDir: string | null;
    /** an Evolu relay to replicate through */
    relayUrl?: string;
    /** the Quota Manager funding WARD owners on that relay (Suite Sync) */
    quotaManagerUrl?: string;
    /** in-memory backends instead of Evolu (tests, and `--memory`) */
    memory?: boolean;
    /** say what each replica stores (`--verbose`) */
    log?: (line: string) => void;
}

export class Wardd {
    private readonly stores = new Map<string, Promise<WardStore>>();
    private readonly backends: WardBackend[] = [];

    private constructor(private readonly opts: WarddOptions) {}

    static create(opts: WarddOptions): Promise<Wardd> {
        return Promise.resolve(new Wardd(opts));
    }

    /**
     * Open (or return the already-open) store for a wallet.
     *
     * KEYED BY THE CREDENTIAL TOO, not by the public wardId alone: a cached store is handed only to
     * a caller presenting the same WARD owner secret that opened it. Otherwise the first opener --
     * with a wrong secret, or none -- would decide which Evolu owner every later caller's writes go
     * to, and anyone knowing the wardId could drive a store opened by someone else.
     */
    openStore(params: { wardId: string; wardOwnerSecret?: string }): Promise<WardStore> {
        const wardId = toHex(toBytes(params.wardId));
        const credential = params.wardOwnerSecret
            ? createHash('sha256').update(params.wardOwnerSecret.toLowerCase()).digest('hex')
            : 'none';
        const key = `${wardId}:${credential}`;
        let store = this.stores.get(key);
        if (!store) {
            store = this.openBackend(params).then(opened => {
                const { log } = this.opts;
                const backend = log ? loggingBackend(opened, log) : opened;
                this.backends.push(backend);

                return new WardStore(backend);
            });
            this.stores.set(key, store);
            store.catch(() => this.stores.delete(key));
        }

        return store;
    }

    private openBackend(params: {
        wardId: string;
        wardOwnerSecret?: string;
    }): Promise<WardBackend> {
        if (this.opts.memory) return Promise.resolve(new InMemoryWardBackend());
        if (!params.wardOwnerSecret) {
            return Promise.reject(new Error('openStore needs the WARD owner secret'));
        }

        return EvoluWardBackend.open({
            wardId: toBytes(params.wardId),
            wardOwnerSecret: params.wardOwnerSecret,
            dataDir: this.opts.dataDir,
            relayUrl: this.opts.relayUrl,
            quotaManagerUrl: this.opts.quotaManagerUrl,
        });
    }

    async close(): Promise<void> {
        await Promise.all(this.backends.map(b => b.close()));
        this.stores.clear();
    }
}
