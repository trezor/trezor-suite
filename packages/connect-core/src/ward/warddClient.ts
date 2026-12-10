// A client of `wardd`, the local WARD service, speaking the relay contract
// (`packages/ward-core/relay.md`, version 4.x). The frames are restated rather than imported
// because `@trezor/connect` is published and the contract's types live in a private package.

import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, randomBytes } from '@noble/hashes/utils.js';

import { type WarddStream, defaultWarddSocket, openWarddSocket } from './warddSocket';

export { defaultWarddSocket } from './warddSocket';
export const WARDD_RELAY_VERSION = '4.0';

// Restated from ward-core's `relayProof`: HMAC-SHA256(utf8(token), utf8(tag) || clientNonce ||
// warddNonce). The handshake is unchanged since relay 3.0, hence the v3 tags.
const PROOF_WARDD = 'WARD RELAY v3 wardd';
const PROOF_CLIENT = 'WARD RELAY v3 client';

const relayProof = (
    token: string,
    tag: string,
    clientNonce: Uint8Array,
    warddNonce: Uint8Array,
) => {
    const enc = new TextEncoder();

    return hmac(
        sha256,
        enc.encode(token),
        new Uint8Array([...enc.encode(tag), ...clientNonce, ...warddNonce]),
    );
};

const isHex32 = (value: unknown): value is string =>
    typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);

const sameBytes = (a: Uint8Array, b: Uint8Array) => {
    if (a.length !== b.length) return false;
    let diff = 0;
    a.forEach((byte, i) => {
        diff |= byte ^ b[i]!;
    });

    return diff === 0;
};

/** A protobuf message by name, JSON body, bytes as hex. */
export type WarddMessage = { name: string; message: Record<string, unknown> };

type WarddFrame =
    | { id: number; deviceCall: WarddMessage }
    | { id: number; result: Record<string, unknown> }
    | { id: number; error: { code: string; message: string } };

/** A refusal from wardd; `code` is the contract's error code (`wm_conflict`, `needs_rejoin`, ...). */
export class WarddError extends Error {
    constructor(
        readonly code: string,
        message: string,
    ) {
        super(`${code}: ${message}`);
        this.name = 'WarddError';
    }
}

export type OnDeviceCall = (message: WarddMessage) => Promise<WarddMessage>;

export type WarddClientOptions = {
    /** Defaults to `defaultWarddSocket()`. */
    socket?: string;
    /** The pairing token wardd was started with. */
    token: string;
    /** Opens the socket where Node's `net` must not be used. */
    open?: (socketPath: string) => Promise<WarddStream>;
    /**
     * Ends a `connect` that has not finished. A wardd that accepts the socket and never completes
     * the handshake would otherwise keep the caller waiting, and the socket open, for good.
     */
    signal?: AbortSignal;
};

type Pending = {
    resolve: (result: Record<string, unknown>) => void;
    reject: (error: Error) => void;
    onDeviceCall?: OnDeviceCall;
};

/**
 * Converts messages between Connect's codec and the relay, which omits absent fields. The decoder
 * yields `null` for an absent scalar and `{}` for an absent submessage, and the latter matters: a
 * WARD leaf part sets exactly one arm, so `{ encrypted: {...}, plaintext: {} }` would be refused.
 * Empty lists stay because Connect's schemas require repeated fields, and the top-level object stays
 * even when empty (`WardSync {}` is a message).
 */
export const stripAbsent = (value: unknown): any => {
    const strip = (v: unknown, nested: boolean): unknown => {
        if (Array.isArray(v)) return v.map(item => strip(item, false)).filter(i => i !== undefined);
        if (v && typeof v === 'object') {
            const entries = Object.entries(v)
                .map(([k, inner]) => [k, strip(inner, true)] as const)
                .filter(([, inner]) => inner !== undefined);

            return entries.length || !nested ? Object.fromEntries(entries) : undefined;
        }

        return v === null ? undefined : v;
    };

    return strip(value, false);
};

/**
 * Opens the socket unless the signal aborts first, in which case it rejects with the signal's
 * reason. A socket that opens after the abort has no caller left to close it, so it is closed here.
 */
type OpenUnlessAbortedParams = {
    open: (socketPath: string) => Promise<WarddStream>;
    socketPath: string;
    signal?: AbortSignal;
};

const openUnlessAborted = ({
    open,
    socketPath,
    signal,
}: OpenUnlessAbortedParams): Promise<WarddStream> => {
    const opening = open(socketPath);
    if (!signal) return opening;

    return new Promise((resolve, reject) => {
        const abort = () => {
            opening.then(
                lateSocket => lateSocket.close(),
                () => {},
            );
            reject(signal.reason);
        };
        signal.addEventListener('abort', abort, { once: true });
        opening.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
    });
};

export class WarddClient {
    private nextId = 1;
    private readonly pending = new Map<number, Pending>();
    private closed?: Error;

    private constructor(private readonly socket: WarddStream) {
        socket.onLine(line => this.onFrame(line));
        socket.onClose(() => this.fail(new WarddError('closed', 'wardd closed the connection')));
    }

    /**
     * Opens the socket and runs the handshake. wardd proves the token first and the token never
     * crosses the socket, so a process squatting on the socket learns nothing and gets no device
     * access.
     */
    static async connect(options: WarddClientOptions): Promise<WarddClient> {
        const { signal } = options;
        signal?.throwIfAborted();
        const socketPath = options.socket ?? defaultWarddSocket();
        let socket: WarddStream;
        try {
            socket = await openUnlessAborted({
                open: options.open ?? openWarddSocket,
                socketPath,
                signal,
            });
        } catch (error) {
            if (signal?.aborted) throw signal.reason;
            throw new WarddError(
                'unreachable',
                `wardd is not reachable at ${socketPath || 'its socket'}: ${
                    error instanceof Error ? error.message : String(error)
                }`,
            );
        }
        const client = new WarddClient(socket);
        // Closing the client rejects the pending hello or auth, and the catch below reports the
        // abort instead of the `closed` error that follows from it.
        const abortHandshake = () => client.close();
        signal?.addEventListener('abort', abortHandshake, { once: true });
        try {
            // An abort that came while the socket was opening has already fired its event.
            signal?.throwIfAborted();
            const clientNonce = randomBytes(32);
            const { nonce, proof } = await client.call('hello', {
                version: WARDD_RELAY_VERSION,
                nonce: bytesToHex(clientNonce),
            });
            if (
                !isHex32(nonce) ||
                !isHex32(proof) ||
                !sameBytes(
                    hexToBytes(proof),
                    relayProof(options.token, PROOF_WARDD, clientNonce, hexToBytes(nonce)),
                )
            ) {
                throw new WarddError('unauthorised', 'wardd did not prove the pairing token');
            }
            await client.call('auth', {
                proof: bytesToHex(
                    relayProof(options.token, PROOF_CLIENT, clientNonce, hexToBytes(nonce)),
                ),
            });
        } catch (error) {
            client.close();
            throw signal?.aborted ? signal.reason : error;
        } finally {
            signal?.removeEventListener('abort', abortHandshake);
        }

        return client;
    }

    /** One call; wardd may send `deviceCall`s before the result, each answered by `onDeviceCall`. */
    call(
        method: string,
        params: Record<string, unknown> = {},
        onDeviceCall?: OnDeviceCall,
    ): Promise<Record<string, unknown>> {
        if (this.closed) return Promise.reject(this.closed);
        const id = this.nextId++;

        return new Promise((resolve, reject) => {
            this.pending.set(id, { resolve, reject, onDeviceCall });
            this.socket.write(JSON.stringify({ id, method, params }));
        });
    }

    close() {
        this.socket.close();
        this.fail(new WarddError('closed', 'the client closed the connection'));
    }

    private fail(error: Error) {
        this.closed ??= error;
        for (const { reject } of this.pending.values()) reject(error);
        this.pending.clear();
    }

    private onFrame(data: string) {
        let frame: WarddFrame;
        try {
            frame = JSON.parse(data);
        } catch {
            return;
        }
        const waiting = this.pending.get(frame.id);
        if (!waiting) return;
        if ('deviceCall' in frame) {
            this.answer(frame.id, frame.deviceCall, waiting.onDeviceCall);

            return;
        }
        this.pending.delete(frame.id);
        if ('error' in frame) waiting.reject(new WarddError(frame.error.code, frame.error.message));
        else waiting.resolve(frame.result);
    }

    // Every deviceCall gets a reply, an error as a `Failure`, so wardd ends the conversation and
    // releases the wallet instead of waiting forever.
    private async answer(id: number, message: WarddMessage, onDeviceCall?: OnDeviceCall) {
        let reply: WarddMessage;
        try {
            if (!onDeviceCall) throw new Error(`no device to answer ${message.name}`);
            reply = await onDeviceCall(message);
        } catch (error) {
            reply = {
                name: 'Failure',
                message: { message: error instanceof Error ? error.message : String(error) },
            };
        }
        if (!this.closed) this.socket.write(JSON.stringify({ id, deviceReply: reply }));
    }
}
