// The relay contract between wardd and every wallet integration; see `relay.md`.
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { concatBytes } from './bytes';

/** A client and wardd that disagree on the major version refuse each other at `hello`. */
export const RELAY_PROTOCOL_VERSION = '4.0';

/** Domain tags of the handshake proofs: wardd's (in `hello`) and the client's (in `auth`). */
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

    return hmac(sha256, enc.encode(token), concatBytes(enc.encode(tag), clientNonce, warddNonce));
};

/** A protobuf message by name, with a JSON body and bytes as hex. */
export interface RelayMessage {
    name: string;
    message: Record<string, unknown>;
}

export type RelayMethod =
    /** Handshake, first frame: `{ version, nonce }` -> `{ version, wardd, nonce, proof }`. */
    | 'hello'
    /** Handshake, second frame: `{ proof }` -> `{}`. Unlocks every call. */
    | 'auth'
    /** `{ wardId?, wardOwnerSecret? }` -> `{ counter, root }`; no `wardId` is the device's own. */
    | 'openStore'
    /** Answer one pull outside a conversation: `{ request, staged? }` -> WardEntryAck body. */
    | 'serveEntry'
    /** WardLeafAck body -> `{ counter, root }`. */
    | 'applyResult'
    /** `{ to_counter, to_root?, limit? }` -> `{ links }`, newest first. */
    | 'serveChain'
    /** `{}` -> `{ counter, root }`. */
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
