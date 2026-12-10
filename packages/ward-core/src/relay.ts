// The relay contract between wardd and every wallet integration; see `relay.md`.
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';

import { concatBytes } from './bytes';

/** A client and wardd that disagree on the major version refuse each other at `hello`. */
export const RELAY_PROTOCOL_VERSION = '1.0';

/** Domain tags of the handshake proofs: wardd's (in `hello`) and the client's (in `auth`). */
export const RELAY_PROOF_WARDD = 'WARD RELAY v1 wardd';
export const RELAY_PROOF_CLIENT = 'WARD RELAY v1 client';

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
    /** Open the wallet's replica with its WARD owner secret. All byte fields are hex. */
    | 'openStore'
    /** Answer one pull outside a conversation: `{ request, staged? }` -> WardEntryAck body. */
    | 'serveEntry'
    /** Apply a device result (a WardLeafAck body, a write or a flush) and publish it to the WM. */
    | 'applyResult'
    /** Conversation: sync the device's head with the WM (verify the chain to it, or catch up along it). */
    | 'sync'
    /**
     * Conversation without the WM: walk the device to the replica's head. It persists the head only
     * where the user allowed it, or on a firmware built without a WM.
     */
    | 'catchUp'
    /** Confirm and publish a revert to a locally buildable, attested { counter, root }. */
    | 'revert'
    /** Buildable historical targets with their manager-signed display dates. */
    | 'recoveryTargets'
    /** Tests only (`--adversarial-tests`): serve an older state, which the device must refuse. */
    | 'adversarialCatchUpToOlderHead'
    | 'adversarialServeEntry'
    /** Conversation: flush the offline queue, `{ maxBatch? }`, then publish and sync. */
    | 'flush'
    /** `{}` -> `{ counter, root, wmCounter, wmRoot }`. */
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
    | 'wm_conflict'
    /** The WM holds a head BELOW the device's: its register regressed. Needs a rollback. */
    | 'wm_behind'
    /** The device's head is off the WM's history (a fork); `sync` with `{ rejoin: true }`. */
    | 'needs_rejoin'
    /** The WM did not answer; the device keeps its last head and shows reads as unproven. */
    | 'wm_unavailable'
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
