/**
 * THE RELAY CONTRACT between `wardd` and every integration (Connect, HWI, BHWI/async-hwi).
 * See `relay.md` for the prose. Versioned: a client and wardd that disagree on the major version
 * refuse each other at `hello`.
 *
 * Transport: a unix domain socket (a named pipe on Windows) in a directory only the user can enter,
 * one JSON object per line ('\n'-terminated UTF-8). No web page can reach it. Protobuf messages
 * travel by NAME with a JSON body (bytes as lowercase hex), so a binding needs no WARD definitions:
 * it maps `name` to its own message-type ID only at the frame pipe.
 *
 *     client -> wardd  { id, method, params }                  a call
 *     wardd  -> client { id, deviceCall: { name, message } }   "send this to the device"
 *     client -> wardd  { id, deviceReply: { name, message } }  the device's answer (pulls included)
 *     wardd  -> client { id, result } | { id, error }          the call is over
 *
 * One call is one CONVERSATION: while it runs the client holds its device session exclusively,
 * and every `deviceCall` for that `id` is answered with exactly one `deviceReply` before wardd
 * sends the next. A device-initiated pull (WardEntryRequest, WardChainRequest) is simply a
 * `deviceReply` whose name is the pull; wardd answers it with the next `deviceCall`.
 */

import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

/**
 * 4.0: the relay moved from a loopback WebSocket to a unix domain socket with line framing.
 * The handshake is 3.0's: the pairing token never crosses the socket. `hello` swaps 32-byte nonces
 * and wardd proves it holds the token; only then does the client prove it in `auth`. A process
 * holding the socket path while wardd is down therefore learns neither the token nor anything sent
 * after it.
 */
export const RELAY_PROTOCOL_VERSION = '4.0';

/** Domain tags of the two handshake proofs: wardd's (in `hello`) and the client's (in `auth`).
 * Unchanged since 3.0: the handshake did not change with the transport. */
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

/** A protobuf message by name, JSON body, bytes as hex. */
export interface RelayMessage {
    name: string;
    message: Record<string, unknown>;
}

export type RelayMethod =
    /**
     * Handshake, first frame on every socket: `{ version, nonce }` -> `{ version, wardd, nonce,
     * proof }`, wardd's nonce and its proof (`RELAY_PROOF_WARDD`). The client checks the proof
     * before it sends anything else.
     */
    | 'hello'
    /** Handshake, second frame: `{ proof }` (`RELAY_PROOF_CLIENT`) -> `{}`. Unlocks every call. */
    | 'auth'
    /**
     * Open the wallet's store, `{ wardId?, wardOwnerSecret? }` (hex). Without `wardId` the store is
     * the device's own wallet, which wardd asks the device for (`WardSync`).
     */
    | 'openStore'
    /** Answer one pull outside a conversation: `{ request, staged? }` -> WardEntryAck body. */
    | 'serveEntry'
    /**
     * Store a device result (WardLeafAck / WardFlushQueueAck body) under the device's step
     * signature; with `{ sync: true }`, sync the device to it in the same call.
     */
    | 'applyResult'
    /** Conversation: catch the device up to the replica's head along the chain; it persists it. */
    | 'sync'
    /** Conversation: walk the device up to the replica's head (`WardCatchUp`), which it persists. */
    | 'catchUp'
    /**
     * ADVERSARIAL TESTS, on a wardd started with `--adversarial-tests` only: offer the device an
     * older head (`{ counter }`), or answer a pull from the tree at one (`{ request, counter }`).
     * The device must refuse both.
     */
    | 'adversarialCatchUpToOlderHead'
    | 'adversarialServeEntry'
    /** Conversation: flush the offline queue, `{ maxBatch? }`, then publish and sync. */
    | 'flush'
    /** `{}` -> `{ counter, root, behind, corrupt }`. */
    | 'status';

export interface RelayCall {
    id: number;
    method: RelayMethod;
    params: Record<string, unknown>;
}

export interface RelayDeviceCall {
    id: number;
    deviceCall: RelayMessage;
}

export interface RelayDeviceReply {
    id: number;
    deviceReply: RelayMessage;
}

export interface RelayResult {
    id: number;
    result: Record<string, unknown>;
}

export type RelayErrorCode =
    | 'bad_request'
    | 'unauthorised'
    | 'version_mismatch'
    | 'no_store'
    | 'device_failure'
    /** The result was minted on a head that has since moved: sync, and flush again. */
    | 'wm_conflict'
    | 'internal';

export interface RelayError {
    id: number;
    error: { code: RelayErrorCode; message: string };
}

export type ClientFrame = RelayCall | RelayDeviceReply;
export type WarddFrame = RelayDeviceCall | RelayResult | RelayError;

export const isDeviceCall = (f: WarddFrame): f is RelayDeviceCall => 'deviceCall' in f;
export const isResult = (f: WarddFrame): f is RelayResult => 'result' in f;
export const isError = (f: WarddFrame): f is RelayError => 'error' in f;
