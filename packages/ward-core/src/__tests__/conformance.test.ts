/**
 * Conformance against the Python reference (`trezorlib.ward_trie`, firmware repo). Every value in
 * the fixture was produced there -- see `scripts/gen-vectors.py` -- so passing means this port
 * computes the same roots, proofs and commits byte for byte.
 */
import { concatBytes, toBytes, toHex } from '../bytes';
import { leafIsDelete } from '../serve';
import { OP_COMMIT, OP_REVERT, WardTrie } from '../store';
import {
    EMPTY_ROOT,
    WardTrieError,
    deleteRoot,
    insertRoot,
    updateRoot,
    valueDigest,
    verifyMembership,
    verifyNonmembership,
} from '../trie';
import vectors from './fixtures/vectors.json';

const hex = (v: string) => toBytes(v);
const hexes = (vs: string[]) => vs.map(hex);

describe('ward-core conformance with trezorlib.ward_trie', () => {
    it('agrees on the empty root', () => {
        expect(toHex(EMPTY_ROOT)).toBe(vectors.empty_root);
    });

    it('verifies the firmware frozen vectors', () => {
        const f = vectors.frozen;
        expect(
            verifyMembership(
                hex(f.member),
                hex(f.member_commit),
                hexes(f.member_proof),
                hex(f.root),
            ),
        ).toBe(true);
        expect(
            verifyNonmembership(
                hex(f.absent),
                hex(f.witness),
                hex(f.witness_commit),
                hexes(f.proof),
                hex(f.root),
            ),
        ).toBe(true);
        // the witness equal to the target proves presence, not absence
        expect(
            verifyNonmembership(
                hex(f.witness),
                hex(f.witness),
                hex(f.witness_commit),
                hexes(f.proof),
                hex(f.root),
            ),
        ).toBe(false);
        // a relabelled split bit misses the root (the leaf-most step branches on bit 4)
        const relabelled = Uint8Array.from([5, ...hex(f.proof[0]!).slice(1)]);
        expect(
            verifyNonmembership(
                hex(f.absent),
                hex(f.witness),
                hex(f.witness_commit),
                [relabelled, ...hexes(f.proof.slice(1))],
                hex(f.root),
            ),
        ).toBe(false);
    });

    it('computes every commit the reference does', () => {
        for (const c of vectors.commits) {
            expect(toHex(valueDigest(c.content))).toBe(c.commit);
        }
    });

    it.each(vectors.runs.map(r => [r.seed, r.shared_prefix_bytes, r] as const))(
        'replays run seed=%s shared=%s: roots, proofs, and the verifier-derived roots',
        (_seed, _shared, run) => {
            const store = new WardTrie();
            for (const step of run.steps as any[]) {
                const key = hex(step.key);
                const before = store.rootOrEmpty();
                let derived: Uint8Array;
                if (step.op === 'delete') {
                    derived = deleteRoot(
                        key,
                        store.commit(key),
                        store.membershipProof(key),
                        before,
                    );
                    store.remove(key);
                } else {
                    const newCommit = valueDigest(step.leaf.content);
                    if (step.op === 'update') {
                        derived = updateRoot(
                            key,
                            store.commit(key),
                            newCommit,
                            store.membershipProof(key),
                            before,
                        );
                    } else {
                        const [proof, wk, wc] = store.nonmembershipProof(key);
                        derived = insertRoot(key, newCommit, proof, before, wk, wc);
                    }
                    store.set(key, step.leaf);
                }
                expect(store.root() === null ? null : toHex(store.root()!)).toBe(step.root);
                expect(toHex(derived)).toBe(step.root ?? vectors.empty_root);
                expect(store.root()).toEqual(store.rebuildRoot()); // the cache never drifts

                if (step.membership) {
                    const m = step.membership;
                    expect(store.membershipProof(hex(m.key)).map(toHex)).toEqual(m.proof);
                    expect(toHex(store.commit(hex(m.key)))).toBe(m.commit);
                }
                if (step.nonmembership) {
                    const n = step.nonmembership;
                    const [proof, wk, wc] = store.nonmembershipProof(hex(n.key));
                    expect(proof.map(toHex)).toEqual(n.proof);
                    expect(toHex(wk!)).toBe(n.witness_key);
                    expect(toHex(wc!)).toBe(n.witness_commit);
                }
            }
        },
    );

    it('serves a batch from the staged scratch tree exactly as the reference does', () => {
        const base = new WardTrie().scratch(
            Object.entries(vectors.batch.base).map(([k, v]) => [hex(k), hex((v as any).commit)]),
        );
        expect(toHex(base.rootOrEmpty())).toBe(vectors.batch.base_root);
        const staged: [Uint8Array, Uint8Array][] = [];
        for (const s of vectors.batch.served as any[]) {
            const view = base.scratch(staged);
            expect(toHex(view.rootOrEmpty())).toBe(s.root_before);
            const key = hex(s.key);
            if (s.present) {
                expect(view.membershipProof(key).map(toHex)).toEqual(s.proof);
            } else {
                const [proof, wk, wc] = view.nonmembershipProof(key);
                expect(proof.map(toHex)).toEqual(s.proof);
                expect([toHex(wk!), toHex(wc!)]).toEqual([s.witness_key, s.witness_commit]);
            }
            staged.push([key, hex(s.staged_commit)]);
        }
    });

    it('agrees on the transition log: newest link wins, and the fork point', () => {
        const store = new WardTrie();
        for (const l of vectors.log.links) {
            store.record({
                fromCounter: l.from_counter,
                fromRoot: l.from_root ? hex(l.from_root) : null,
                toCounter: l.to_counter,
                toRoot: l.to_root ? hex(l.to_root) : null,
                authCommit: hex(l.auth_commit),
                operation: l.operation === 'revert' ? OP_REVERT : OP_COMMIT,
            });
        }
        for (const e of vectors.log.ending_at) {
            expect(store.linksEndingAt(e.to_counter, hex(e.to_root)).map(l => l.toCounter)).toEqual(
                e.counters,
            );
        }
        for (const f of vectors.log.fork_point) {
            expect(
                store.forkPoint(
                    [f.a[0] as number, hex(f.a[1] as string)],
                    [f.b[0] as number, hex(f.b[1] as string)],
                ),
            ).toBe(f.k);
        }
    });
});

describe('ward-core refuses what the device refuses', () => {
    it('refuses malformed proofs before hashing', () => {
        const f = vectors.frozen;
        const step = (critBit: number) => concatBytes(Uint8Array.of(critBit), new Uint8Array(32));
        for (const [proof, reason] of [
            [[new Uint8Array(32)], 'invalid length'], // short element
            [[new Uint8Array(34)], 'invalid length'], // long element
            [[step(1), step(4)], 'not a root-to-leaf path'], // reversed
            [[step(1), step(1)], 'not a root-to-leaf path'], // repeated
        ] as const) {
            const change = () =>
                updateRoot(
                    hex(f.member),
                    hex(f.witness_commit),
                    hex(f.witness_commit),
                    proof,
                    hex(f.root),
                );
            expect(change).toThrow(WardTrieError);
            expect(change).toThrow(reason);
        }
    });

    it('refuses an unsettled root and a witness-less insert on a non-empty tree', () => {
        const f = vectors.frozen;
        expect(() => insertRoot(hex(f.member), hex(f.witness_commit), [], null as any)).toThrow(
            'no trusted root',
        );
        expect(() => insertRoot(hex(f.absent), hex(f.witness_commit), [], hex(f.root))).toThrow(
            'witness',
        );
    });
});

describe('ward-core commits to the sealed content only', () => {
    it('ignores the identity and reads an empty content as a delete', () => {
        const content = `01${'6e'.repeat(12)}${'74'.repeat(16)}63`;
        const a = new WardTrie();
        const b = new WardTrie();
        a.set(new Uint8Array(32), { identity: `01${'69'.repeat(30)}`, content });
        b.set(new Uint8Array(32), { identity: null, content });
        expect(a.root()).toEqual(b.root());
        expect(leafIsDelete({ identity: null, content })).toBe(false);
        expect(leafIsDelete({ identity: content, content: '' })).toBe(true);
    });
});
