/**
 * A FAKE DEVICE: just enough of the firmware's host-facing rules to drive every wardd conversation
 * without an emulator -- a firmware built without a WARD Manager (the MVP). It is strict where
 * wardd could get things wrong -- it verifies every link's auth_commit and every proof against its
 * running root -- and models nothing a host cannot see (screens, sealing, storage).
 *
 * A request that pulls starts a WORKFLOW, a generator that yields what the device sends and
 * receives the host's answer, as the firmware's workflows await pulls; the rest answer outright.
 * A thrown error is a `Failure`.
 */
import { ed25519 } from '@noble/curves/ed25519.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { randomBytes } from '@noble/hashes/utils.js';

import {
    EMPTY_ROOT,
    MAX_BATCH,
    type RelayMessage,
    TAG_COMMIT,
    TAG_REVERT,
    TAG_STEP,
    type WardLeaf,
    deleteRoot,
    equalBytes,
    insertRoot,
    toBytes,
    toHex,
    transitionPreimage,
    updateRoot,
    valueDigest,
} from '@trezor/ward-core';

type Json = Record<string, any>;
type Workflow = Generator<RelayMessage, RelayMessage, RelayMessage>;
interface Head {
    counter: number;
    root: Uint8Array;
}

const same = (a: Head, b: Head) => a.counter === b.counter && equalBytes(a.root, b.root);
const wireRoot = (key: string, r: Uint8Array): Json =>
    equalBytes(r, EMPTY_ROOT) ? {} : { [key]: toHex(r) };
const fromWire = (v: string | undefined | null) => (v ? toBytes(v) : EMPTY_ROOT);
const msg = (name: string, message: Json = {}): RelayMessage => ({ name, message });

/**
 * A SEALED part, as a real device builds every leaf: 0x01 || nonce || tag || ct, hex. The fake
 * does not encrypt -- the host never opens a part, so only the framing matters.
 */
const sealed = (bytes: Uint8Array): string =>
    toHex(new Uint8Array([0x01, ...randomBytes(12), ...randomBytes(16), ...bytes]));

export interface WalletKeys {
    kAuth: Uint8Array;
    kSig: Uint8Array;
}

export const newWallet = (): WalletKeys => ({ kAuth: randomBytes(32), kSig: randomBytes(32) });

export class FakeDevice {
    readonly wardId: Uint8Array;
    head: Head = { counter: 0, root: EMPTY_ROOT };
    /** whether a catch-up has stored a head yet (genesis included), as writes need */
    stored = false;
    queue: { entryKey: Uint8Array; leaf: WardLeaf | null }[] = [];
    private inflight: { to: Head; count: number } | null = null;
    private wf: Workflow | null = null;

    constructor(private readonly keys: WalletKeys = newWallet()) {
        this.wardId = ed25519.getPublicKey(keys.kSig);
    }

    /** Queue a change offline. `value` null is a deletion. */
    enqueue(identifier: string, value: string | null) {
        const id = new TextEncoder().encode(identifier);
        this.queue.push({
            entryKey: sha256(id),
            leaf:
                value === null
                    ? null
                    : {
                          identity: sealed(id),
                          content: sealed(new TextEncoder().encode(value)),
                      },
        });
    }

    readonly call = (m: RelayMessage): Promise<RelayMessage> => {
        try {
            let r: IteratorResult<RelayMessage, RelayMessage>;
            if (this.wf) {
                r = this.wf.next(m);
            } else {
                const start = (
                    this as unknown as Record<string, (b: Json) => Workflow | RelayMessage>
                )[`on${m.name}`];
                if (!start) throw new Error(`unexpected ${m.name}`);
                const out = start.call(this, m.message as Json);
                // a one-step request answers outright; a workflow is resumed on each reply
                if (!('next' in out)) return Promise.resolve(out);
                this.wf = out;
                r = this.wf.next(undefined as unknown as RelayMessage);
            }
            if (r.done) this.wf = null;

            return Promise.resolve(r.value);
        } catch (e) {
            this.wf = null;

            return Promise.resolve(msg('Failure', { message: (e as Error).message }));
        }
    };

    private authCommit(from: Head, to: Head, tag = TAG_COMMIT) {
        return hmac(
            sha256,
            this.keys.kAuth,
            transitionPreimage(tag, this.wardId, from.counter, from.root, to.counter, to.root),
        );
    }

    private checkLink(from: Head, to: Head, ac: Uint8Array) {
        if (
            !equalBytes(ac, this.authCommit(from, to)) &&
            !equalBytes(ac, this.authCommit(from, to, TAG_REVERT))
        ) {
            throw new Error('link is not authorised by this wallet');
        }
    }

    /** Walk back from `start` to `stop`'s counter through host-served links; returns where it lands. */
    private *walk(start: Head, stopCounter: number): Generator<RelayMessage, Head, RelayMessage> {
        let cursor = start;
        while (cursor.counter > stopCounter) {
            const reply = yield msg('WardChainRequest', {
                to_counter: cursor.counter,
                ...wireRoot('to_root', cursor.root),
            });
            const links = ((reply.message as Json).links ?? []) as Json[];
            if (!links.length) throw new Error('the host has no link into this state');
            for (const l of links) {
                const to = { counter: l.to_counter, root: fromWire(l.to_root) };
                const from = { counter: l.from_counter, root: fromWire(l.from_root) };
                if (!same(to, cursor)) throw new Error('link does not end where the walk is');
                this.checkLink(from, to, toBytes(l.auth_commit));
                cursor = from;
                if (cursor.counter <= stopCounter) break;
            }
        }

        return cursor;
    }

    /** Without a WM a sync opens no round: the device names its wallet and its counter. */
    onWardSync(): RelayMessage {
        return msg('WardSyncAck', { ward_id: toHex(this.wardId), counter: this.head.counter });
    }

    /**
     * WardCatchUp, as the firmware without a WM: the walk back from the named head must land on
     * the stored head, and the head is then persisted.
     */
    *onWardCatchUp(m: Json): Workflow {
        const to = { counter: m.to_counter as number, root: fromWire(m.to_root) };
        if (to.counter < this.head.counter) {
            throw new Error(
                `the host offered head #${to.counter}, older than #${this.head.counter}`,
            );
        }
        const landed = yield* this.walk(to, this.head.counter);
        if (!same(landed, this.head)) throw new Error('that head does not descend');
        this.head = to;
        this.stored = true;
        // the in-flight change took effect only if THIS head is the one it made
        if (this.inflight && same(this.inflight.to, to)) {
            this.queue.splice(0, this.inflight.count);
        }
        this.inflight = null;

        return msg('WardCatchUpAck', {
            counter: to.counter,
            reverts_crossed: 0,
            persisted: true,
        });
    }

    *onWardFlushQueue(m: Json): Workflow {
        if (!this.stored) throw new Error('flush needs a synced session');
        const batched = (m.max_batch ?? 1) > 1;
        const n = Math.min(m.max_batch ?? 1, MAX_BATCH, this.queue.length);
        if (!n) return msg('WardFlushQueueAck', { remaining: 0 });

        let { root } = this.head;
        let staged: Json | undefined;
        const leaves: Json[] = [];
        for (const change of this.queue.slice(0, n)) {
            const reply = yield msg('WardEntryRequest', {
                entry_key: toHex(change.entryKey),
                ...(staged ? { staged } : {}),
            });
            const ans = reply.message as Json;
            const proof = ((ans.proof ?? []) as string[]).map(toBytes);
            const present = !!ans.sealed_content;
            const oldCommit = present ? valueDigest(ans.sealed_content) : null;
            const newCommit = change.leaf ? valueDigest(change.leaf.content) : null;
            if (present && newCommit) {
                root = updateRoot(change.entryKey, oldCommit!, newCommit, proof, root);
            } else if (present) {
                if (batched) throw new Error('the fake does not stage deletions');
                root = deleteRoot(change.entryKey, oldCommit!, proof, root);
            } else if (newCommit) {
                root = insertRoot(
                    change.entryKey,
                    newCommit,
                    proof,
                    root,
                    ans.witness_entry_key ? toBytes(ans.witness_entry_key) : null,
                    ans.witness_commit ? toBytes(ans.witness_commit) : null,
                );
            } else {
                throw new Error('the fake does not model deleting an absent entry');
            }
            staged = newCommit
                ? { entry_key: toHex(change.entryKey), commit: toHex(newCommit) }
                : undefined;
            leaves.push({
                entry_key: toHex(change.entryKey),
                sealed_identity: change.leaf?.identity ?? '',
                sealed_content: change.leaf?.content ?? '',
            });
        }

        const to = { counter: this.head.counter + n, root };
        this.inflight = { to, count: n };
        const authorisation = {
            counter: to.counter,
            auth_commit: toHex(this.authCommit(this.head, to)),
            // without a WM the step is signed for the HOST, under TAG_STEP
            wm_sig: toHex(
                ed25519.sign(
                    transitionPreimage(
                        TAG_STEP,
                        this.wardId,
                        this.head.counter,
                        this.head.root,
                        to.counter,
                        to.root,
                    ),
                    this.keys.kSig,
                ),
            ),
            remaining: this.queue.length - n,
        };

        return msg(
            'WardFlushQueueAck',
            batched
                ? { ...authorisation, from_counter: this.head.counter, leaves }
                : { ...leaves[0], ...authorisation },
        );
    }
}
