/**
 * Transitions as the device authorises them: the tags it signs under, the preimage, and the check
 * a host runs with `ward_id` alone. Without a WARD Manager (the MVP) the device signs each step
 * for the host (TAG_STEP), and that signature is what a host stores a step on. The WARD Manager
 * (H4) adds its own tags, sessions and attestations here.
 */
import { ed25519 } from '@noble/curves/ed25519.js';

import { concatBytes, u32 } from './bytes';
import { EMPTY_ROOT } from './trie';

const ascii = (s: string) => new TextEncoder().encode(s);

export const TAG_COMMIT = ascii('WARD COMMIT v3');
export const TAG_REVERT = ascii('WARD REVERT v3');
/** Without a WM (firmware built `--ward-without-wm`): the step signed for the HOST. */
export const TAG_STEP = ascii('WARD STEP v2');
/** Mirrors the firmware's `apps.ward.transition.MAX_BATCH`. */
export const MAX_BATCH = 8;

const rootOrEmpty = (root: Uint8Array | null | undefined) => root ?? EMPTY_ROOT;

/** len8(tag) || tag || ward_id || from_counter || from_root || to_counter || to_root */
export const transitionPreimage = (
    tag: Uint8Array,
    wardId: Uint8Array,
    fromCounter: number,
    fromRoot: Uint8Array | null | undefined,
    toCounter: number,
    toRoot: Uint8Array | null | undefined,
): Uint8Array =>
    concatBytes(
        Uint8Array.of(tag.length),
        tag,
        wardId,
        u32(fromCounter),
        rootOrEmpty(fromRoot),
        u32(toCounter),
        rootOrEmpty(toRoot),
    );

/**
 * Verify a device's `wm_sig` with `ward_id` alone -- which IS the Ed25519 public key. Without a WARD
 * Manager it is the device's step signature (TAG_STEP), bound to no session.
 */
export const verifyWmSig = (
    wardId: Uint8Array,
    fromCounter: number,
    fromRoot: Uint8Array | null | undefined,
    toCounter: number,
    toRoot: Uint8Array | null | undefined,
    sig: Uint8Array,
    tag: Uint8Array,
    sessionNonce: Uint8Array = new Uint8Array(0),
): boolean => {
    try {
        return ed25519.verify(
            sig,
            concatBytes(
                transitionPreimage(tag, wardId, fromCounter, fromRoot, toCounter, toRoot),
                sessionNonce,
            ),
            wardId,
        );
    } catch {
        return false;
    }
};
