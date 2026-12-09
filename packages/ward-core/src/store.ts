/**
 * The host's side of the trie: the leaves it holds, the proofs it serves, and its transition log.
 * A port of `trezorlib.ward_trie.WardTrie` / `TransitionLog`.
 */
import { type BytesLike, equalBytes, toHex } from './bytes';
import { Prover } from './prover';
import { EMPTY_ROOT, PROOF_ELEM_LEN, valueDigest } from './trie';

export const OP_COMMIT = 'commit';
export const OP_REVERT = 'revert';
export type LinkOperation = typeof OP_COMMIT | typeof OP_REVERT;

/**
 * One transition, as a host logs it. The operation is RECORDED, not derived: telling a COMMIT
 * from a REVERT means computing the MAC under both tags, which needs K_auth -- which the host
 * does not have. `null` roots are the empty tree.
 */
export interface Link {
    fromCounter: number;
    fromRoot: Uint8Array | null;
    toCounter: number;
    toRoot: Uint8Array | null;
    authCommit: Uint8Array;
    operation: LinkOperation;
}

const sameRoot = (a: Uint8Array | null, b: Uint8Array | null) =>
    equalBytes(a ?? EMPTY_ROOT, b ?? EMPTY_ROOT);

export class TransitionLog {
    links: Link[] = [];
    /** counter -> the device's `wm_sig` for the transition that reached it */
    wmSigs = new Map<number, Uint8Array>();

    record(link: Link, wmSig?: Uint8Array): Link {
        if (link.operation !== OP_COMMIT && link.operation !== OP_REVERT) {
            throw new Error(`unknown link operation: ${link.operation}`);
        }
        this.links.push(link);
        if (wmSig) this.wmSigs.set(link.toCounter, wmSig);

        return link;
    }

    /**
     * The predecessors of a state, walking BACK from it -- the device's backward walk. THE NEWEST
     * MATCH WINS where several rows end at the same (counter, root): once a demotion exists a
     * counter can be reached twice, and the later edge is the live history.
     */
    linksEndingAt(toCounter: number, toRoot: Uint8Array | null, limit = 64): Link[] {
        const out: Link[] = [];
        let counter = toCounter;
        let root = toRoot;
        while (out.length < limit) {
            let found: Link | undefined;
            for (let i = this.links.length - 1; i >= 0; i--) {
                const link = this.links[i]!;
                if (link.toCounter === counter && sameRoot(link.toRoot, root)) {
                    found = link;
                    break;
                }
            }
            if (!found) break;
            out.push(found);
            counter = found.fromCounter;
            root = found.fromRoot;
        }

        return out;
    }

    /** The last counter two states share, walking both back; null if never. */
    forkPoint(a: [number, Uint8Array | null], b: [number, Uint8Array | null]): number | null {
        let [ac, ar] = a;
        let [bc, br] = b;
        while (!(ac === bc && sameRoot(ar, br))) {
            if (ac >= bc) {
                const [prev] = this.linksEndingAt(ac, ar, 1);
                if (!prev) return null;
                [ac, ar] = [prev.fromCounter, prev.fromRoot];
            } else {
                const [prev] = this.linksEndingAt(bc, br, 1);
                if (!prev) return null;
                [bc, br] = [prev.fromCounter, prev.fromRoot];
            }
        }

        return ac;
    }
}

/**
 * A stored leaf exactly as the device built it: the sealed identity, kept beside the leaf and not
 * committed, and the sealed content the trie commits to. An empty content is a deletion.
 */
export interface WardLeaf {
    identity?: BytesLike | null;
    content?: BytesLike | null;
}

const hexToKey = (hex: string) => Uint8Array.from(hex.match(/../g)!.map(h => parseInt(h, 16)));

/** The Rust prover holds the authenticated tree. Sealed blobs and history live beside it. */
export class WardTrie extends TransitionLog {
    private commits = new Map<string, Uint8Array>();
    blobs = new Map<string, WardLeaf>();
    counter = 0;
    private prover = new Prover();

    set(entryKey: Uint8Array, leaf: WardLeaf): void {
        const digest = valueDigest(leaf.content);
        this.prover.set(entryKey, digest);
        const key = toHex(entryKey);
        this.commits.set(key, digest);
        this.blobs.set(key, leaf);
    }

    remove(entryKey: Uint8Array): void {
        const key = toHex(entryKey);
        if (!this.commits.has(key)) return;
        this.prover.remove(entryKey);
        this.commits.delete(key);
        this.blobs.delete(key);
    }

    has(entryKey: Uint8Array): boolean {
        return this.commits.has(toHex(entryKey));
    }

    commit(entryKey: Uint8Array): Uint8Array {
        const digest = this.commits.get(toHex(entryKey));
        if (!digest) throw new Error('entry_key is not in the tree');

        return digest.slice();
    }

    get size(): number {
        return this.commits.size;
    }

    root(): Uint8Array | null {
        return this.size ? this.prover.root() : null;
    }

    rootOrEmpty(): Uint8Array {
        return this.root() ?? EMPTY_ROOT;
    }

    rebuildRoot(): Uint8Array | null {
        return this.size ? this.prover.root(true) : null;
    }

    membershipProof(entryKey: Uint8Array): Uint8Array[] {
        if (!this.has(entryKey)) throw new Error('entry_key is not in the tree');

        return this.nonmembershipProof(entryKey)[0];
    }

    nonmembershipProof(entryKey: Uint8Array): [Uint8Array[], Uint8Array | null, Uint8Array | null] {
        if (!this.size) return [[], null, null];
        const proof = this.prover.proof(entryKey);
        const steps = [];
        for (let i = 64; i < proof.length; i += PROOF_ELEM_LEN) {
            steps.push(proof.subarray(i, i + PROOF_ELEM_LEN));
        }

        return [steps, proof.subarray(0, 32), proof.subarray(32, 64)];
    }

    scratch(staged: readonly [Uint8Array, Uint8Array][] = []): WardTrie {
        const copy = new WardTrie();
        for (const [key, digest] of this.commits) {
            copy.prover.set(hexToKey(key), digest);
            copy.commits.set(key, digest);
        }
        for (const [key, digest] of staged) {
            copy.prover.set(key, digest);
            copy.commits.set(toHex(key), digest.slice());
        }
        copy.blobs = new Map(this.blobs);
        copy.counter = this.counter;

        return copy;
    }
}
