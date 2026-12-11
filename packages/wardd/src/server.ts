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
/** Before the handshake only `hello` and `auth` are expected, and both are short. */
const MAX_PREAUTH_LINE_BYTES = 4 * 1024;
/** A client that has not proved the token by then is disconnected. */
const HANDSHAKE_TIMEOUT_MS = 10_000;
/** Calls refused for coming before the handshake, before the connection is closed. */
const MAX_PREAUTH_REFUSALS = 3;
const MAX_CONNECTIONS = 64;
/** Replies a client leaves unread, in bytes, before it is disconnected. */
const MAX_UNSENT_BYTES = 8 * 1024 * 1024;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/** A value from a client, safe to log: printable ASCII, and short. */
const printable = (value: string) => value.replace(/[^\x20-\x7e]/g, '?').slice(0, 64);

type ReadFrame = { frame: ClientFrame; refusal?: undefined } | { refusal: string };

/**
 * A line, checked for the frame's shape before anything reads it: a positive integer id, and a
 * call with a method name and object params, or a device reply with a name and an object message.
 * Every value a client sends is otherwise untrusted, and reading a field of the wrong type must
 * not crash wardd.
 */
const readFrame = (line: string): ReadFrame => {
    let parsed: unknown;
    try {
        parsed = JSON.parse(line);
    } catch {
        return { refusal: 'not JSON' };
    }
    if (!isPlainObject(parsed)) return { refusal: 'a frame is a JSON object' };
    const { id } = parsed;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
        return { refusal: 'a frame needs a positive integer id' };
    }
    if ('deviceReply' in parsed) {
        const reply = parsed.deviceReply;
        if (
            !isPlainObject(reply) ||
            typeof reply.name !== 'string' ||
            (reply.message !== undefined && !isPlainObject(reply.message))
        ) {
            return { refusal: 'a deviceReply needs a name and an object message' };
        }

        return { frame: { id, deviceReply: { name: reply.name, message: reply.message ?? {} } } };
    }
    if (typeof parsed.method !== 'string') return { refusal: 'a call needs a method name' };
    if (parsed.params !== undefined && !isPlainObject(parsed.params)) {
        return { refusal: 'params must be an object' };
    }

    // Any name: `handle` answers one wardd does not know with `bad_request`.
    return {
        frame: { id, method: parsed.method as RelayCall['method'], params: parsed.params ?? {} },
    };
};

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
    // Only a refused connection proves nobody listens: a socket we may not open, or a wardd too
    // busy to accept, is no stale file to remove.
    const probed = await new Promise<'live' | 'stale' | string>(resolve => {
        const probe = net.createConnection(socketPath);
        probe.once('connect', () => {
            probe.destroy();
            resolve('live');
        });
        probe.once('error', (error: NodeJS.ErrnoException) =>
            resolve(
                error.code === 'ECONNREFUSED' || error.code === 'ENOENT'
                    ? 'stale'
                    : (error.code ?? 'unknown'),
            ),
        );
    });
    if (probed === 'live') throw new Error(`another wardd is listening on ${socketPath}`);
    if (probed !== 'stale') {
        throw new Error(`cannot tell whether a wardd is listening on ${socketPath} (${probed})`);
    }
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
    /** How long a client has to prove the pairing token; see `HANDSHAKE_TIMEOUT_MS`. */
    handshakeTimeoutMs?: number;
    /** Connections served at once; see `MAX_CONNECTIONS`. */
    maxConnections?: number;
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
    const m = reply.message ?? {};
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
    const m = message.message ?? {};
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
        const staged =
            Array.isArray(p.staged) && p.staged.length ? ` staged=${p.staged.length}` : '';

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
    server.maxConnections = opts.maxConnections ?? MAX_CONNECTIONS;
    const sockets = new Set<net.Socket>();

    server.on('connection', socket => {
        const conn = ++connections;
        sockets.add(socket);
        log(`[${conn}] connected`);
        let closing = false;
        const isOpen = () => !closing && !socket.destroyed && socket.writable;
        let authed = false;
        let preauthRefusals = 0;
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
            if (!isOpen()) return;
            // A client that does not read its replies would have them buffered here without end.
            if (socket.writableLength > MAX_UNSENT_BYTES) {
                closing = true;
                socket.destroy();

                return;
            }
            socket.write(`${JSON.stringify(frame)}\n`);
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

        /**
         * Ends the connection: what was sent is flushed, then the socket is destroyed, so a client
         * that keeps its side open cannot go on sending. Nothing it sends afterwards is read.
         */
        const closeConnection = (reason: string) => {
            if (closing) return;
            closing = true;
            cancelPending(reason);
            socket.end(() => socket.destroy());
            setTimeout(() => socket.destroy(), 1_000).unref();
        };
        /** Answers a frame that breaks the protocol, and ends the connection. */
        const refuse = (id: number, code: RelayErrorCode, message: string) => {
            fail(id, code, message);
            log(`[${conn}] refused: ${message}`);
            closeConnection(message);
        };

        const handshakeTimer = setTimeout(
            () => refuse(0, 'unauthorised', 'no handshake in time'),
            opts.handshakeTimeoutMs ?? HANDSHAKE_TIMEOUT_MS,
        );
        handshakeTimer.unref();

        socket.on('close', () => {
            clearTimeout(handshakeTimer);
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
                clearTimeout(handshakeTimer);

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
                        closeConnection(reason);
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
            const read = readFrame(line);
            if (read.refusal !== undefined) return refuse(0, 'bad_request', read.refusal);
            const { frame } = read;
            if ('deviceReply' in frame) {
                // Strict pairing: a reply nothing waits for means the two sides disagree about
                // the conversation, so the connection ends rather than guessing.
                const waiting = takePending(frame.id);
                if (!waiting) return refuse(frame.id, 'bad_request', 'no deviceCall is waiting');

                return waiting.resolve(frame.deviceReply);
            }
            const { id } = frame;
            if (active.has(id)) return refuse(id, 'bad_request', 'call id is already in use');
            const method = printable(frame.method);
            if (!authed && frame.method !== 'hello' && frame.method !== 'auth') {
                // Answered, so a client that called too early can still say hello -- a few times.
                fail(id, 'unauthorised', 'hello and auth first');
                preauthRefusals++;
                if (preauthRefusals >= MAX_PREAUTH_REFUSALS) {
                    closeConnection('too many calls before the handshake');
                }

                return;
            }
            active.add(id);
            log(`[${conn}] #${id} ${method}${describeCall(frame)}`);
            handle(frame).then(
                result => {
                    active.delete(id);
                    log(`[${conn}] #${id} ${method} ok ${outcome(frame.method, result)}`);
                    send({ id, result });
                },
                (e: unknown) => {
                    active.delete(id);
                    // Any other error is `internal`, with its message: a WM's refusal arrives
                    // that way, and the client acts on what it says. Only this client reads it.
                    const isRelayFailure = e instanceof RelayFailure;
                    const detail = e instanceof Error ? e.message : 'not an Error';
                    log(
                        `[${conn}] #${id} ${method} FAILED ${isRelayFailure ? e.code : 'internal'}: ${printable(detail)}`,
                    );
                    takePending(id);
                    if (isRelayFailure) fail(id, e.code, e.message);
                    else fail(id, 'internal', detail.slice(0, 1_000));
                    // a failed handshake ends the socket
                    if ((frame.method === 'hello' || frame.method === 'auth') && isRelayFailure) {
                        closeConnection(detail);
                    }
                },
            );
        };

        // One frame per line, read as bytes: each chunk is searched for line ends once, and a line
        // that grows past the limit -- a few KiB before the handshake -- ends the connection.
        let parts: Buffer[] = [];
        let partBytes = 0;
        socket.on('data', (chunk: Buffer) => {
            let start = 0;
            let end = chunk.indexOf(0x0a, start);
            while (end >= 0 && !closing) {
                parts.push(chunk.subarray(start, end));
                const line = Buffer.concat(parts).toString('utf8');
                parts = [];
                partBytes = 0;
                if (line.trim()) {
                    try {
                        onLine(line);
                    } catch (e) {
                        // Never reached by design; if it is, this connection ends and wardd lives.
                        log(
                            `[${conn}] internal error: ${printable(e instanceof Error ? e.message : 'not an Error')}`,
                        );
                        refuse(0, 'internal', 'internal error');
                    }
                }
                start = end + 1;
                end = chunk.indexOf(0x0a, start);
            }
            if (closing) return;
            if (start < chunk.length) {
                parts.push(chunk.subarray(start));
                partBytes += chunk.length - start;
            }
            if (partBytes > (authed ? MAX_LINE_BYTES : MAX_PREAUTH_LINE_BYTES)) {
                parts = [];
                refuse(0, 'bad_request', 'frame too long');
            }
        });
    });

    return {
        socketPath: opts.socketPath,
        close: () =>
            new Promise<void>(resolve => {
                for (const client of sockets) client.destroy();
                // Node removes a unix socket's file itself when its server closes.
                server.close(() => resolve());
            }),
    };
};
