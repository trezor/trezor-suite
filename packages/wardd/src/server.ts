/**
 * wardd: the host side of WARD's entry operations, as the relay protocol (`relay.ts` in
 * ward-core) over a WebSocket on 127.0.0.1.
 *
 * The client drives the device. When the device pulls an entry, the client asks wardd
 * (`serveEntry`), which answers from the wallet's trie with a proof; when a write returns the leaf
 * the device built, the client hands it to wardd (`applyResult`), which stores it verbatim and
 * records the write's TRANSITION -- the link, with its `auth_commit`, into the new head. Another
 * device of the wallet catches up by walking those links back (`serveChain`). wardd holds no key
 * and opens nothing: it cannot read an entry or check a link, and the device refuses any leaf,
 * absence or link that does not prove against the head it stored.
 *
 * TWO GATES. A browser page can open a socket to localhost, so an Origin header -- which only a
 * browser sends, and which page script cannot forge -- must be on the allow-list, as for Trezor
 * Bridge. And EVERY client must prove the pairing token (`hello`, then `auth`) before anything
 * else. wardd proves it first, so a client never reveals anything to an impostor on the port.
 *
 * A store is the trie and transition log of one wallet, kept in memory and, with `dataDir`, saved
 * as a JSON snapshot after each write, so a restart serves the same tree and chain.
 */
import { randomBytes, timingSafeEqual } from 'crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs';
import { type AddressInfo } from 'net';
import { join } from 'path';
import { type WebSocket, WebSocketServer } from 'ws';

import {
    OP_COMMIT,
    RELAY_PROOF_CLIENT,
    RELAY_PROOF_WARDD,
    RELAY_PROTOCOL_VERSION,
    type RelayCall,
    type RelayErrorCode,
    type WardResultJson,
    WardTrie,
    applyResult,
    relayProof,
    serveChain,
    serveEntry,
    toBytes,
    toHex,
} from '@trezor/ward-core';

export const DEFAULT_PORT = 21329;

export const DEFAULT_ORIGINS = [
    'https://suite.trezor.io',
    'https://connect.trezor.io',
    'http://localhost:8000',
    'http://localhost:8088',
];

export class RelayFailure extends Error {
    constructor(
        readonly code: RelayErrorCode,
        message: string,
    ) {
        super(message);
    }
}

export interface ServerOptions {
    token: string;
    port?: number;
    allowedOrigins?: readonly string[];
    /** Where each wallet's trie is saved (`<wardId>.json`); without it stores live in memory. */
    dataDir?: string;
    /** One line per call and outcome; values and the token are never logged. */
    log?: (line: string) => void;
}

const NONCE_HEX = /^[\da-f]{64}$/i;
const WARD_ID_HEX = /^[\da-f]{2,128}$/i;

const major = (version: string) => version.split('.')[0];

const proofMatches = (given: unknown, expected: Uint8Array) => {
    if (typeof given !== 'string' || !NONCE_HEX.test(given)) return false;
    const bytes = Buffer.from(given, 'hex');

    return bytes.length === expected.length && timingSafeEqual(bytes, Buffer.from(expected));
};

interface Snapshot {
    counter: number;
    leaves: [string, string | null, string][];
    /** [fromCounter, fromRoot, toCounter, toRoot, authCommit], oldest first; roots null = empty */
    links?: [number, string | null, number, string | null, string][];
}

/** The wallets' tries, by `wardId`, each saved after every write when there is a `dataDir`. */
export class Stores {
    private stores = new Map<string, WardTrie>();

    constructor(private readonly dataDir?: string) {
        if (dataDir) mkdirSync(dataDir, { recursive: true });
    }

    private file(wardId: string) {
        return this.dataDir ? join(this.dataDir, `${wardId}.json`) : null;
    }

    open(wardId: string): WardTrie {
        const id = wardId.toLowerCase();
        let store = this.stores.get(id);
        if (store) return store;
        store = new WardTrie();
        const file = this.file(id);
        if (file) {
            let snapshot: Snapshot | null = null;
            try {
                snapshot = JSON.parse(readFileSync(file, 'utf8')) as Snapshot;
            } catch (e) {
                if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
            }
            if (snapshot) {
                for (const [key, identity, content] of snapshot.leaves) {
                    store.set(toBytes(key), { identity, content });
                }
                for (const [
                    fromCounter,
                    fromRoot,
                    toCounter,
                    toRoot,
                    authCommit,
                ] of snapshot.links ?? []) {
                    store.record({
                        fromCounter,
                        fromRoot: fromRoot ? toBytes(fromRoot) : null,
                        toCounter,
                        toRoot: toRoot ? toBytes(toRoot) : null,
                        authCommit: toBytes(authCommit),
                        operation: OP_COMMIT,
                    });
                }
                store.counter = snapshot.counter;
            }
        }
        this.stores.set(id, store);

        return store;
    }

    save(wardId: string): void {
        const file = this.file(wardId.toLowerCase());
        const store = this.stores.get(wardId.toLowerCase());
        if (!file || !store) return;
        const hex = (v: unknown) => (v == null ? null : toHex(toBytes(v as string)));
        const snapshot: Snapshot = {
            counter: store.counter,
            leaves: [...store.blobs].map(([key, leaf]) => [
                key,
                hex(leaf.identity),
                hex(leaf.content) ?? '',
            ]),
            links: store.links.map(link => [
                link.fromCounter,
                link.fromRoot ? toHex(link.fromRoot) : null,
                link.toCounter,
                link.toRoot ? toHex(link.toRoot) : null,
                toHex(link.authCommit),
            ]),
        };
        // written aside and renamed over: a crash leaves the old snapshot or the new one
        writeFileSync(`${file}.tmp`, JSON.stringify(snapshot));
        renameSync(`${file}.tmp`, file);
    }
}

/**
 * Store the leaf a write built and record its transition: the device has already adopted the
 * root it produces, at `counter`, so the store must reach the same tree. A counter that does not
 * move the store forward by one is a write this store did not see the base of, and is refused,
 * as is a write without the `auth_commit` that makes it a link another device can follow.
 */
export const applyLeaf = (store: WardTrie, result: WardResultJson): void => {
    if (!result.entry_key || !/^[\da-f]{64}$/i.test(result.entry_key)) {
        throw new RelayFailure('bad_request', 'a result names its 32-byte entry_key');
    }
    if (!result.auth_commit || !/^[\da-f]{64}$/i.test(result.auth_commit)) {
        throw new RelayFailure('bad_request', 'a write carries its 32-byte auth_commit');
    }
    if (result.counter !== store.counter + 1) {
        throw new RelayFailure(
            'bad_request',
            `this write moves the wallet to #${result.counter}, but the store is at #${store.counter}`,
        );
    }
    applyResult(store, result);
};

export const startServer = (opts: ServerOptions): Promise<{ port: number; close: () => void }> => {
    const log = opts.log ?? (() => {});
    const allowed = new Set(opts.allowedOrigins ?? DEFAULT_ORIGINS);
    const stores = new Stores(opts.dataDir);
    const wss = new WebSocketServer({
        host: '127.0.0.1',
        port: opts.port ?? DEFAULT_PORT,
        verifyClient: ({ origin }: { origin?: string }) => !origin || allowed.has(origin),
    });
    let connections = 0;

    wss.on('connection', (socket: WebSocket) => {
        const conn = ++connections;
        let expectedClientProof: Uint8Array | null = null;
        let authed = false;
        let wardId: string | null = null;
        const send = (frame: object) => socket.send(JSON.stringify(frame));

        const handle = (call: RelayCall): Record<string, unknown> => {
            const p = (call.params ?? {}) as Record<string, any>;
            if (call.method === 'hello') {
                if (
                    typeof p.version !== 'string' ||
                    major(p.version) !== major(RELAY_PROTOCOL_VERSION)
                ) {
                    throw new RelayFailure(
                        'version_mismatch',
                        `wardd speaks ${RELAY_PROTOCOL_VERSION}`,
                    );
                }
                if (expectedClientProof || authed) {
                    throw new RelayFailure('unauthorised', 'one hello per socket');
                }
                if (typeof p.nonce !== 'string' || !NONCE_HEX.test(p.nonce)) {
                    throw new RelayFailure('unauthorised', 'hello needs a 32-byte nonce');
                }
                const clientNonce = toBytes(p.nonce);
                const warddNonce = new Uint8Array(randomBytes(32));
                expectedClientProof = relayProof(
                    opts.token,
                    RELAY_PROOF_CLIENT,
                    clientNonce,
                    warddNonce,
                );

                return {
                    version: RELAY_PROTOCOL_VERSION,
                    wardd: 'wardd/1.0.0',
                    nonce: toHex(warddNonce),
                    proof: toHex(
                        relayProof(opts.token, RELAY_PROOF_WARDD, clientNonce, warddNonce),
                    ),
                };
            }
            if (call.method === 'auth') {
                if (!expectedClientProof || authed) {
                    throw new RelayFailure('unauthorised', 'auth follows one hello');
                }
                if (!proofMatches(p.proof, expectedClientProof)) {
                    throw new RelayFailure('unauthorised', 'wrong pairing token');
                }
                authed = true;

                return {};
            }
            if (!authed) throw new RelayFailure('unauthorised', 'hello and auth first');
            if (call.method === 'openStore') {
                if (typeof p.wardId !== 'string' || !WARD_ID_HEX.test(p.wardId)) {
                    throw new RelayFailure('bad_request', 'openStore names the wallet: wardId');
                }
                wardId = p.wardId;
                const store = stores.open(p.wardId);

                return { counter: store.counter, root: toHex(store.rootOrEmpty()) };
            }
            if (wardId === null) throw new RelayFailure('no_store', 'openStore first');
            const store = stores.open(wardId);
            switch (call.method) {
                case 'serveEntry':
                    return { ...serveEntry(store, p.request ?? {}) };
                case 'serveChain':
                    if (!Number.isInteger(p.to_counter) || p.to_counter < 0) {
                        throw new RelayFailure('bad_request', 'serveChain names to_counter');
                    }

                    return {
                        links: serveChain(
                            store,
                            p.to_counter,
                            p.to_root ?? null,
                            Math.min(Number(p.limit ?? 64), 64),
                        ),
                    };
                case 'applyResult':
                    applyLeaf(store, p as WardResultJson);
                    stores.save(wardId);

                    return { counter: store.counter, root: toHex(store.rootOrEmpty()) };
                case 'status':
                    return { counter: store.counter, root: toHex(store.rootOrEmpty()) };
                default:
                    throw new RelayFailure('bad_request', `unknown method ${call.method}`);
            }
        };

        socket.on('message', (data: Buffer) => {
            let call: RelayCall;
            try {
                call = JSON.parse(data.toString());
            } catch {
                socket.close(1007, 'not JSON');

                return;
            }
            try {
                const result = handle(call);
                log(`[${conn}] #${call.id} ${call.method} ok`);
                send({ id: call.id, result });
            } catch (e) {
                const code = e instanceof RelayFailure ? e.code : 'internal';
                log(`[${conn}] #${call.id} ${call.method} FAILED ${code}: ${(e as Error).message}`);
                send({ id: call.id, error: { code, message: (e as Error).message } });
            }
        });
    });

    return new Promise(resolve => {
        wss.on('listening', () =>
            resolve({
                port: (wss.address() as AddressInfo).port,
                close: () => {
                    for (const client of wss.clients) client.terminate();
                    wss.close();
                },
            }),
        );
    });
};
