/**
 * The relay endpoint: `relay.md` over a local stream socket, one JSON object per line.
 *
 * TWO GATES. The socket is a UNIX DOMAIN SOCKET in a directory only the user can enter (a named
 * pipe on Windows), so no web page can reach it and no other user's process can connect. And
 * EVERY client must prove the pairing token (`hello`, then `auth`) before anything else, which
 * keeps out the user's own processes that were not paired. wardd proves it first, so a client
 * never reveals anything to an impostor holding the socket while wardd is down.
 */
import { randomBytes, timingSafeEqual } from 'crypto';
import { promises as fs } from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';

import {
    type ClientFrame,
    RELAY_PROOF_CLIENT,
    RELAY_PROOF_WARDD,
    RELAY_PROTOCOL_VERSION,
    type RelayCall,
    type RelayErrorCode,
    type RelayMessage,
    type WarddFrame,
    relayProof,
    toBytes,
    toHex,
} from '@trezor/ward-core';

import {
    adversarialCatchUpToOlderHead,
    adversarialServeEntry,
    isAdversarialMethod,
} from './adversarial';
import { type Device, RelayFailure, type WardHost, expectReply } from './host';
import { type Wardd } from './service';

const DEVICE_REPLY_TIMEOUT_MS = 120_000;
const CONVERSATION_TIMEOUT_MS = 900_000;
/** One frame per line; a line longer than this closes the connection. */
const MAX_LINE_BYTES = 16 * 1024 * 1024;

/**
 * Where wardd listens: `<data-dir>/wardd.sock`, or on Windows the user's named pipe. The data
 * directory is created 0700, which is what keeps other users out on every platform (macOS and the
 * BSDs ignore a socket file's own mode).
 */
export const defaultSocketPath = (dataDir: string) =>
    process.platform === 'win32'
        ? `\\\\.\\pipe\\trezor-wardd-${os.userInfo().username}`
        : path.join(dataDir, 'wardd.sock');

/**
 * Refuse a socket in a directory others can enter, and clear a STALE socket file left by a wardd
 * that did not shut down -- but never another wardd's live socket, nor anything that is not a socket.
 */
const prepareSocketPath = async (socketPath: string) => {
    if (process.platform === 'win32') return;
    const dir = await fs.stat(path.dirname(socketPath));
    if (dir.mode & 0o077) {
        throw new Error(
            `${path.dirname(socketPath)} is open to other users (mode ${(dir.mode & 0o777).toString(8)}); ` +
                'put the socket in a directory only you can enter (chmod 700)',
        );
    }
    const existing = await fs.lstat(socketPath).catch(() => null);
    if (!existing) return;
    if (!existing.isSocket()) throw new Error(`${socketPath} exists and is not a socket`);
    const live = await new Promise<boolean>(resolve => {
        const probe = net.createConnection(socketPath);
        probe.once('connect', () => {
            probe.destroy();
            resolve(true);
        });
        probe.once('error', () => resolve(false));
    });
    if (live) throw new Error(`another wardd is listening on ${socketPath}`);
    await fs.unlink(socketPath);
};

export interface ServerOptions {
    wardd: Wardd;
    token: string;
    /** the unix socket (or Windows named pipe) to listen on; see `defaultSocketPath` */
    socketPath: string;
    deviceReplyTimeoutMs?: number;
    /**
     * One line per exchange: the call, its outcome, and every device message by NAME. Payloads,
     * values and the token are never logged; keys and roots are shortened.
     */
    log?: (line: string) => void;
    /**
     * Allow the ADVERSARIAL TEST methods (`adversarial*`): a hostile host serving the device an
     * older state, which the device must refuse. Never on in normal use (`--adversarial-tests`).
     */
    adversarialTests?: boolean;
}

const short = (hex: unknown) => (typeof hex === 'string' && hex ? `${hex.slice(0, 12)}…` : '-');

/** The replies that report the device's stored head, and the field that holds its root: as a
 * sync starts (`WardSyncAck`), and after an adoption (`WardAdoptAck` answering `WardVerifyChain`,
 * a rejoin included -- directly, or after the links the device pulled for it). Other counters (a
 * step not yet adopted in `WardLeafAck`, a session-only catch-up's `WardAdoptAck`) are not the
 * stored head. */
const HEAD_REPLIES: Record<string, string> = {
    WardSyncAck: 'root',
    WardAdoptAck: 'new_root',
};
const ADOPTING_REQUESTS = ['WardVerifyChain'];
/** The host's answers to the device's pulls. A conversation goes on through them, so the reply
 * that follows one answers the request that opened the conversation, not the pull's answer. */
const PULL_ANSWERS = ['WardChainLinkAck', 'WardEntryAck'];

/** The device's stored head a reply to `request` reports, for the log; empty for every other
 * reply. A `WardSyncAck` names its root only at genesis -- above it an absent root is "not said",
 * not the empty tree (see `WardHost.sync`) -- so only its counter is logged there. A `wm_behind`
 * adoption adopted nothing: its `counter` is the device's unchanged head, and the line says so. */
const headOf = (reply: RelayMessage, request: string): string => {
    const rootField = HEAD_REPLIES[reply.name];
    if (!rootField) return '';
    if (reply.name === 'WardAdoptAck' && !ADOPTING_REQUESTS.includes(request)) return '';
    const m = (reply.message ?? {}) as Record<string, unknown>;
    const counter = Number(m.counter ?? 0);
    const unsaid = reply.name === 'WardSyncAck' && counter > 0 && m[rootField] === undefined;
    // and the round's freshness: the nonce the device minted, signed with the WM's challenge in
    // its session proof -- what the WM verifies before it opens the session
    const round =
        reply.name === 'WardSyncAck'
            ? `${m.nonce ? ` nonce=${short(m.nonce)}` : ''}${m.session_proof ? ' +session_proof' : ''}`
            : '';

    const behind = reply.name === 'WardAdoptAck' && m.wm_behind ? ' wm_behind' : '';

    return ` counter=${counter}${unsaid || behind ? '' : ` root=${short(m[rootField])}`}${round}${behind}`;
};

/** What a request to the device carries, for the log, where it says more than its name: the
 * WM's challenge a `WardSync` passes on, and the WM attestation a `WardVerifyChain` carries
 * inline. */
const carriedBy = (message: RelayMessage): string => {
    const m = (message.message ?? {}) as Record<string, unknown>;
    if (message.name === 'WardSync') {
        return m.wm_challenge ? ` challenge=${short(m.wm_challenge)}` : '';
    }
    if (!ADOPTING_REQUESTS.includes(message.name) || m.to_counter === undefined) return '';
    // a uint64: a number or a decimal string, depending on the client's encoder
    const seconds = Number(m.timestamp);
    const at =
        Number.isFinite(seconds) && seconds > 0
            ? ` at ${new Date(seconds * 1000).toISOString().replace('.000Z', 'Z')}`
            : '';

    return ` #${Number(m.from_counter ?? 0)} -> #${Number(m.to_counter ?? 0)} root=${short(m.to_root)}${at}`;
};

/** What a call is about, in a few words: the path for a pull, the wallet for a store. */
const describeCall = (call: RelayCall): string => {
    const p = (call.params ?? {}) as Record<string, any>;
    if (call.method === 'serveEntry') {
        const staged = p.staged?.length ? ` staged=${p.staged.length}` : '';

        return ` entry=${short(p.request?.entry_key)}${staged}`;
    }
    if (call.method === 'openStore') {
        return p.wardId ? ` ward=${short(p.wardId)}` : " ward=(the device's own)";
    }

    return '';
};

const outcome = (method: string, result: Record<string, unknown>): string => {
    if (method === 'serveEntry') {
        return result.sealed_content ? 'present' : 'absent';
    }
    const parts = [];
    if ('counter' in result) parts.push(`counter=${String(result.counter)}`);
    if ('root' in result) parts.push(`root=${short(result.root)}`);
    if ('remaining' in result) parts.push(`remaining=${String(result.remaining)}`);
    if (result.wmAvailable === false) parts.push('(WM unavailable)');

    return parts.join(' ') || 'ok';
};

const NONCE_HEX = /^[0-9a-f]{64}$/;
const proofMatches = (given: unknown, expected: Uint8Array) =>
    typeof given === 'string' &&
    NONCE_HEX.test(given) &&
    timingSafeEqual(Buffer.from(given, 'hex'), Buffer.from(expected));
const major = (v: string) => v.split('.')[0];

/** The wallet of the device the client relays, asked with `WardSync`. */
const askWardId = async (device: Device): Promise<string> => {
    const ack = expectReply(await device({ name: 'WardSync', message: {} }), 'WardSyncAck');
    if (typeof ack.ward_id !== 'string') {
        throw new RelayFailure('device_failure', 'the device reported no ward_id');
    }

    return ack.ward_id;
};

export const startServer = async (opts: ServerOptions) => {
    const log = opts.log ?? (() => {});
    let connections = 0;
    await prepareSocketPath(opts.socketPath);
    const server = net.createServer();
    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(opts.socketPath, () => {
            server.off('error', reject);
            resolve();
        });
    });
    if (process.platform !== 'win32') await fs.chmod(opts.socketPath, 0o600);
    const sockets = new Set<net.Socket>();

    server.on('connection', socket => {
        const conn = ++connections;
        sockets.add(socket);
        log(`[${conn}] connected`);
        const isOpen = () => !socket.destroyed && socket.writable;
        let authed = false;
        // set by `hello`: what the client's `auth` proof must equal
        let expectedClientProof: Uint8Array | null = null;
        let host: WardHost | null = null;
        const pending = new Map<
            number,
            {
                resolve: (reply: RelayMessage) => void;
                reject: (e: Error) => void;
                timer: ReturnType<typeof setTimeout>;
            }
        >();
        const active = new Set<number>();
        const send = (frame: WarddFrame) => {
            if (isOpen()) socket.write(`${JSON.stringify(frame)}\n`);
        };
        const fail = (id: number, code: RelayErrorCode, message: string) =>
            send({ id, error: { code, message } });

        const takePending = (id: number) => {
            const waiting = pending.get(id);
            if (waiting) {
                clearTimeout(waiting.timer);
                pending.delete(id);
            }

            return waiting;
        };

        const cancelPending = (reason: string) => {
            for (const id of pending.keys()) {
                takePending(id)?.reject(new RelayFailure('device_failure', reason));
            }
        };

        socket.on('close', () => {
            sockets.delete(socket);
            log(`[${conn}] closed`);
            cancelPending('the client went away');
        });
        socket.on('error', () => {
            socket.destroy();
            cancelPending('the client connection failed');
        });

        const handle = async (call: RelayCall): Promise<Record<string, unknown>> => {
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
            let deadline: number | undefined;
            // the request the device's next reply answers: a pull's answer does not open one
            let opened = '';
            const device: Device = message =>
                new Promise((resolve, reject) => {
                    if (!isOpen()) {
                        reject(new RelayFailure('device_failure', 'the client went away'));

                        return;
                    }
                    if (!PULL_ANSWERS.includes(message.name)) opened = message.name;
                    const answering = opened;
                    const now = performance.now();
                    deadline ??= now + CONVERSATION_TIMEOUT_MS;
                    const timeout = Math.min(
                        opts.deviceReplyTimeoutMs ?? DEVICE_REPLY_TIMEOUT_MS,
                        deadline - now,
                    );
                    const expire = () => {
                        const reason = 'timed out waiting for the client device';
                        takePending(call.id);
                        reject(new RelayFailure('device_failure', reason));
                        fail(call.id, 'device_failure', reason);
                        // Reconnect so that a late reply cannot answer a later conversation.
                        socket.end();
                        cancelPending(reason);
                    };
                    if (timeout <= 0) {
                        expire();

                        return;
                    }
                    pending.set(call.id, {
                        resolve: reply => {
                            log(
                                `[${conn}] #${call.id}   <- ${reply.name}${headOf(reply, answering)}`,
                            );
                            resolve(reply);
                        },
                        reject,
                        timer: setTimeout(expire, timeout),
                    });
                    log(`[${conn}] #${call.id}   -> ${message.name}${carriedBy(message)}`);
                    send({ id: call.id, deviceCall: message });
                });
            if (call.method === 'openStore') {
                if (p.wardId !== undefined && typeof p.wardId !== 'string') {
                    throw new RelayFailure('bad_request', 'wardId');
                }
                if ('evoluNode' in p) {
                    throw new RelayFailure(
                        'bad_request',
                        'openStore requires the WARD owner secret',
                    );
                }
                if (
                    p.wardOwnerSecret !== undefined &&
                    (typeof p.wardOwnerSecret !== 'string' ||
                        !/^[\da-f]{64}$/i.test(p.wardOwnerSecret))
                ) {
                    throw new RelayFailure('bad_request', 'invalid WARD owner secret');
                }
                // Without a wardId the wallet is the device's own: wardd asks the device, as it
                // does every other device message, through the client.
                const wardId = p.wardId ?? (await askWardId(device));
                host = await opts.wardd.openStore({
                    wardId,
                    wardOwnerSecret: p.wardOwnerSecret,
                });
                const { counter, root, wmAvailable } = await host.status();

                return { counter, root, wmAvailable };
            }
            if (!host) throw new RelayFailure('no_store', 'openStore first');
            // ===================================================================================
            //   ADVERSARIAL TESTS -- a hostile host, on purpose; see adversarial.ts. Refused
            //   unless this wardd was started with `--adversarial-tests`.
            // ===================================================================================
            if (isAdversarialMethod(call.method)) {
                if (!opts.adversarialTests) {
                    throw new RelayFailure(
                        'bad_request',
                        'adversarial tests are off; start wardd with --adversarial-tests',
                    );
                }
                const counter = Number(p.counter);
                if (call.method === 'adversarialCatchUpToOlderHead') {
                    return { ...(await adversarialCatchUpToOlderHead(host, device, counter, log)) };
                }

                return { ...(await adversarialServeEntry(host, p.request ?? {}, counter, log)) };
            }

            switch (call.method) {
                case 'serveEntry':
                    return { ...(await host.serveEntry(p.request ?? {}, p.staged ?? [])) };
                case 'applyResult': {
                    // `sync`: the caller relays the device, so sync it at once. The device signed
                    // a step the WM has now accepted, and it treats its head as unconfirmed until a
                    // sync adopts it; syncing here closes that window in normal use.
                    const { sync, ...result } = p;
                    const applied = await host.applyResult(result);
                    if (!sync || !applied.published) return applied;

                    return { ...applied, synced: { ...(await host.sync(device)) } };
                }
                case 'sync':
                    return { ...(await host.sync(device, { rejoin: !!p.rejoin })) };
                case 'recoveryTargets':
                    return { targets: await host.recoveryTargets() };
                case 'revert':
                    if (
                        typeof p.counter !== 'number' ||
                        (p.root !== null && typeof p.root !== 'string')
                    ) {
                        throw new RelayFailure('bad_request', 'supply the target counter and root');
                    }

                    return { ...(await host.revert(device, p.counter, p.root)) };
                case 'catchUp':
                    return { ...(await host.catchUp(device)) };
                case 'flush':
                    return { ...(await host.flush(device, { maxBatch: p.maxBatch })) };
                case 'status':
                    return host.status();
                default:
                    throw new RelayFailure('bad_request', `unknown method ${String(call.method)}`);
            }
        };

        const onLine = (line: string) => {
            let frame: ClientFrame;
            try {
                frame = JSON.parse(line);
            } catch {
                return fail(0, 'bad_request', 'not JSON');
            }
            if (typeof frame?.id !== 'number') return fail(0, 'bad_request', 'no id');
            if (!isOpen()) return;
            if ('deviceReply' in frame) {
                const waiting = takePending(frame.id);
                if (!waiting) return fail(frame.id, 'bad_request', 'no deviceCall is waiting');

                return waiting.resolve(frame.deviceReply);
            }
            const { id } = frame;
            if (active.has(id)) {
                socket.destroy();
                cancelPending('call id is already in use');

                return;
            }
            active.add(id);
            log(`[${conn}] #${id} ${String(frame.method)}${describeCall(frame)}`);
            handle(frame).then(
                result => {
                    active.delete(id);
                    log(
                        `[${conn}] #${id} ${String(frame.method)} ok ${outcome(frame.method, result)}`,
                    );
                    send({ id, result });
                },
                (e: unknown) => {
                    active.delete(id);
                    log(
                        `[${conn}] #${id} ${String(frame.method)} FAILED ${
                            e instanceof RelayFailure ? e.code : 'internal'
                        }: ${e instanceof Error ? e.message : String(e)}`,
                    );
                    takePending(id);
                    if (e instanceof RelayFailure) fail(id, e.code, e.message);
                    else fail(id, 'internal', e instanceof Error ? e.message : String(e));
                    // a failed handshake ends the socket; "hello first" leaves it to say hello
                    if (
                        (frame.method === 'hello' || frame.method === 'auth') &&
                        e instanceof RelayFailure
                    ) {
                        socket.end();
                    }
                },
            );
        };

        // One frame per line. A line that never ends is refused rather than buffered forever.
        let buffered = '';
        socket.setEncoding('utf8');
        socket.on('data', (chunk: string) => {
            buffered += chunk;
            let end = buffered.indexOf('\n');
            while (end >= 0) {
                const line = buffered.slice(0, end);
                buffered = buffered.slice(end + 1);
                if (line.trim()) onLine(line);
                end = buffered.indexOf('\n');
            }
            if (Buffer.byteLength(buffered) > MAX_LINE_BYTES) {
                fail(0, 'bad_request', 'frame too long');
                socket.destroy();
                cancelPending('frame too long');
            }
        });
    });

    return {
        socketPath: opts.socketPath,
        close: () =>
            new Promise<void>(resolve => {
                for (const client of sockets) client.destroy();
                server.close(() => {
                    if (process.platform === 'win32') return resolve();
                    fs.unlink(opts.socketPath).then(resolve, () => resolve());
                });
            }),
    };
};
