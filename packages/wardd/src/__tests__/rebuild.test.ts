/**
 * H3 history reconstruction on its own: the tree a replica derives from its link log, built from
 * hand-made links with no device, host or Manager. Roots come from a fresh WardTrie replaying the
 * same changes, so every link is genuine unless a test breaks it on purpose.
 */
import { randomBytes } from '@noble/hashes/utils.js';

import { WardTrie, toBytes, toHex } from '@trezor/ward-core';

import { type StoredChange, type StoredLink } from '../backend';
import { materialize } from '../replica';

const hex = (n: number) => toHex(randomBytes(n));
const put = (entryKey = hex(32)): StoredChange => ({
    entryKey,
    leaf: { identity: `01${hex(28)}`, content: `01${hex(28)}` },
});
const del = (entryKey: string): StoredChange => ({ entryKey, leaf: null });

/** The root after applying `steps` in order to the empty tree; null is the empty tree. */
const rootAfter = (steps: StoredChange[][]): string | null => {
    const trie = new WardTrie();
    for (const changes of steps) {
        for (const c of changes) {
            if (c.leaf) trie.set(toBytes(c.entryKey), c.leaf);
            else trie.remove(toBytes(c.entryKey));
        }
    }
    const root = trie.root();

    return root ? toHex(root) : null;
};

/** The commit from `before` (the steps of its branch so far) applying `changes`. */
const commit = (before: StoredChange[][], changes: StoredChange[]): StoredLink => ({
    fromCounter: before.length,
    fromRoot: rootAfter(before),
    toCounter: before.length + 1,
    toRoot: rootAfter([...before, changes]),
    authCommit: hex(32),
    operation: 'commit',
    wmSig: null,
    changes,
});

const at = (link: StoredLink) => ({ counter: link.toCounter, root: toBytes(link.toRoot!) });
const rootHex = (root: Uint8Array | null) => (root ? toHex(root) : null);

/** Three commits on one branch: put a, put b, delete a. */
const history = () => {
    const a = put();
    const s1 = [a];
    const s2 = [put()];
    const s3 = [del(a.entryKey)];
    const l1 = commit([], s1);
    const l2 = commit([s1], s2);
    const l3 = commit([s1, s2], s3);

    return { l1, l2, l3, links: [l1, l2, l3] };
};

describe('H3: rebuilding the tree from the link log', () => {
    it('walks back from the highest head to genesis and replays forward, in any storage order', () => {
        const { l1, l2, l3 } = history();
        const replica = materialize([l3, l1, l2]);

        expect(replica.head.counter).toBe(3);
        expect(rootHex(replica.head.root)).toBe(l3.toRoot);
        expect(rootHex(replica.trie.root())).toBe(l3.toRoot);
        expect(replica.trie.size).toBe(1);
        expect(replica.behind).toBe(false);
        expect(replica.corrupt).toBe(0);
    });

    it('builds the head it is asked for', () => {
        const { l2, links } = history();
        const replica = materialize(links, at(l2));

        expect(replica.head.counter).toBe(2);
        expect(rootHex(replica.trie.root())).toBe(l2.toRoot);
        expect(replica.trie.size).toBe(2);
        expect(replica.behind).toBe(false);
    });

    it('says it is behind when the head asked for cannot be built, and serves the highest one', () => {
        const { links } = history();
        const replica = materialize(links, { counter: 4, root: randomBytes(32) });

        expect(replica.behind).toBe(true);
        expect(replica.head.counter).toBe(3);
    });

    it('builds nothing above a missing link: a head must reach genesis', () => {
        const { l2, l3 } = history();
        const replica = materialize([l2, l3], at(l3));

        expect(replica.behind).toBe(true);
        expect(replica.head.counter).toBe(0);
        expect(replica.trie.size).toBe(0);
    });

    it('leaves out a link whose changes do not reproduce its root, and falls back below it', () => {
        const { l1, l2, l3 } = history();
        const forged: StoredLink = { ...l3, changes: [put()] };
        const replica = materialize([l1, l2, forged]);

        expect(replica.corrupt).toBe(1);
        expect(replica.head.counter).toBe(2);
        expect(rootHex(replica.trie.root())).toBe(l2.toRoot);
    });

    it('leaves out a row that is not a well-formed link instead of failing the rebuild', () => {
        const { links } = history();
        const junk = { toCounter: 'four' } as unknown as StoredLink;
        const replica = materialize([...links, junk]);

        expect(replica.corrupt).toBe(1);
        expect(replica.head.counter).toBe(3);
    });

    it('serves one branch of a fork and keeps the other branch’s links for chain walks', () => {
        const s1 = [put()];
        const onA = put();
        const onB = put();
        const a2 = [onA];
        const a3 = [put()];
        const b2 = [onB];
        const a2Link = commit([s1], a2);
        const a3Link = commit([s1, a2], a3);
        const branchB = commit([s1], b2);
        const links = [commit([], s1), a2Link, a3Link, branchB];

        const highest = materialize(links);
        expect(highest.head.counter).toBe(3);
        expect(rootHex(highest.trie.root())).toBe(a3Link.toRoot);
        expect(highest.trie.links).toHaveLength(4);

        const other = materialize(links, at(branchB));
        expect(other.behind).toBe(false);
        expect(rootHex(other.trie.root())).toBe(branchB.toRoot);
        expect(other.trie.has(toBytes(onB.entryKey))).toBe(true);
        expect(other.trie.has(toBytes(onA.entryKey))).toBe(false);
    });
});
