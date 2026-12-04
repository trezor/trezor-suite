/**
 * The relay protocol between a client (Suite/Connect, trezorlib) and `wardd`, over a WebSocket on
 * 127.0.0.1: JSON frames, bytes as hex. The client drives the device; `wardd` serves the entries
 * the device pulls (`serveEntry`) and stores the leaves it builds (`applyResult`).
 *
 * The pairing token never crosses the socket. `hello` swaps 32-byte nonces and wardd proves it
 * holds the token; only then does the client prove it in `auth`. A process squatting on the port
 * while wardd is down therefore learns neither the token nor anything sent after it.
 */
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

export const RELAY_PROTOCOL_VERSION = '3.0';

/** Domain tags of the two handshake proofs: wardd's (in `hello`) and the client's (in `auth`). */
export const RELAY_PROOF_WARDD = 'WARD RELAY v3 wardd';
export const RELAY_PROOF_CLIENT = 'WARD RELAY v3 client';

/** `HMAC-SHA256(utf8(token), utf8(tag) || clientNonce || warddNonce)`. */
export const relayProof = (
    token: string,
    tag: string,
    clientNonce: Uint8Array,
    warddNonce: Uint8Array,
): Uint8Array => {
    const enc = new TextEncoder();
    const t = enc.encode(tag);
    const msg = new Uint8Array(t.length + clientNonce.length + warddNonce.length);
    msg.set(t, 0);
    msg.set(clientNonce, t.length);
    msg.set(warddNonce, t.length + clientNonce.length);

    return hmac(sha256, enc.encode(token), msg);
};

export type RelayMethod =
    /**
     * Handshake, first frame on every socket: `{ version, nonce }` -> `{ version, wardd, nonce,
     * proof }`, wardd's nonce and its proof (`RELAY_PROOF_WARDD`). The client checks the proof
     * before it sends anything else.
     */
    | 'hello'
    /** Handshake, second frame: `{ proof }` (`RELAY_PROOF_CLIENT`) -> `{}`. Unlocks every call. */
    | 'auth'
    /** Open the wallet's store, `{ wardId }` (hex), the name the client keeps it under. */
    | 'openStore'
    /** Answer one pull: `{ request }` (WardEntryRequest body) -> WardEntryAck body. */
    | 'serveEntry'
    /**
     * Store the leaf a write built and record its transition: WardLeafAck body -> `{ counter,
     * root }`.
     */
    | 'applyResult'
    /**
     * Answer a device's WardChainRequest: `{ to_counter, to_root?, limit? }` -> `{ links }`, the
     * recorded transitions ending at that state, newest first (WardChainLinkAck body).
     */
    | 'serveChain'
    /** `{}` -> `{ counter, root }`. */
    | 'status';

export interface RelayCall {
    id: number;
    method: RelayMethod;
    params: Record<string, unknown>;
}

export interface RelayResult {
    id: number;
    result: Record<string, unknown>;
}

export type RelayErrorCode =
    'bad_request' | 'unauthorised' | 'version_mismatch' | 'no_store' | 'internal';

export interface RelayError {
    id: number;
    error: { code: RelayErrorCode; message: string };
}

export type ClientFrame = RelayCall;
export type WarddFrame = RelayResult | RelayError;

export const isResult = (f: WarddFrame): f is RelayResult => 'result' in f;
export const isError = (f: WarddFrame): f is RelayError => 'error' in f;
