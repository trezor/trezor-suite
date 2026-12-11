/**
 * The replica's choice among several stored rows that end at one state (H3).
 *
 * Several rows can end at one state: forks, two reverts to one tree, a damaged write, or a copy of
 * a genuine row that any holder of the wallet's owner key can store. These pin that the choice is:
 * - REACHABILITY-AWARE: a row whose predecessor nobody holds never hides a genuine path;
 * - DETERMINISTIC: the same rows give the same replica, and serve the same chain, in any order;
 * - BOUNDED: rows that do not lower the counter never make a walk loop, and rows no head is built
 *   through are never replayed.
 */
import { sha256 } from '@noble/hashes/sha2.js';
import { randomBytes } from '@noble/hashes/utils.js';

import { WardTrie, serveChain, toBytes, toHex } from '@trezor/ward-core';

import { type StoredChange, type StoredLink } from '../backend';
import { type Head, materialize, servedKey } from '../replica';

const hex = (n: number) => toHex(randomBytes(n));
const hexOrNull = (root: Uint8Array | null) => (root ? toHex(root) : null);

/** A well-formed sealed part, as a device frames one. */
const newChange = (): StoredChange => ({
    entryKey: hex(32),
    leaf: { identity: `01${hex(28)}`, content: `01${hex(40)}` },
});

/** A genuine row's authorisation: the same step always gets the same one, so shared history
 * built twice is the same rows. */
const authFor = (counter: number, root: string | null) =>
    toHex(sha256(new TextEncoder().encode(`${counter}/${root ?? ''}`)));

/**
 * The rows of a genuine history: one transition per step, each reproducing the root it names.
 */
const historyOf = (steps: StoredChange[][]): StoredLink[] => {
    const trie = new WardTrie();
    const rows: StoredLink[] = [];
    let counter = 0;
    for (const changes of steps) {
        const fromRoot = hexOrNull(trie.root());
        for (const change of changes) {
            if (change.leaf) trie.set(toBytes(change.entryKey), change.leaf);
            else trie.remove(toBytes(change.entryKey));
        }
        const toRoot = hexOrNull(trie.root());
        const toCounter = counter + changes.length;
        rows.push({
            fromCounter: counter,
            fromRoot,
            toCounter,
            toRoot,
            authCommit: authFor(toCounter, toRoot),
            operation: 'commit',
            wmSig: null,
            changes,
        });
        counter = toCounter;
    }

    return rows;
};

const steps = (count: number) => Array.from({ length: count }, () => [newChange()]);

const headOf = (row: StoredLink): Head => ({
    counter: row.toCounter,
    root: row.toRoot ? toBytes(row.toRoot) : null,
});

/** A copy of `row`: the same step, but from a predecessor nobody holds and with its own
 * authorisation. */
const unreachableCopy = (row: StoredLink): StoredLink => ({
    ...row,
    fromCounter: Math.max(0, row.toCounter - 1),
    fromRoot: hex(32),
    authCommit: hex(32),
});

/** A second path into `row`'s state straight from genesis, whose changes cannot reproduce it. */
const corruptPath = (row: StoredLink): StoredLink => ({
    ...row,
    fromCounter: 0,
    fromRoot: null,
    authCommit: hex(32),
    changes: [newChange()],
});

/** A seeded shuffle, so a failing order can be replayed. */
const shuffled = <T>(items: readonly T[], seed: number): T[] => {
    const out = [...items];
    let state = seed;
    for (let i = out.length - 1; i > 0; i--) {
        state = (state * 1103515245 + 12345) % 2 ** 31;
        const j = state % (i + 1);
        [out[i], out[j]] = [out[j]!, out[i]!];
    }

    return out;
};

/** What a host makes of `rows`: its head, and the chain it serves a device walking back from it. */
const outcome = (rows: readonly StoredLink[], want?: Head) => {
    const replica = materialize(rows, want);

    return {
        counter: replica.head.counter,
        root: hexOrNull(replica.head.root),
        behind: replica.behind,
        corrupt: replica.corrupt,
        leaves: replica.trie.size,
        served: serveChain(replica.trie, replica.head.counter, replica.head.root, 1000),
    };
};

describe('H3: choosing among several rows into one state', () => {
    it('never lets a row whose predecessor nobody holds hide the genuine head', () => {
        const genuine = historyOf(steps(6));
        const top = genuine.at(-1)!;
        // A copy into every state of the history, stored before and after the genuine rows.
        const copies = genuine.map(unreachableCopy);
        for (const rows of [
            [...genuine, ...copies],
            [...copies, ...genuine],
        ]) {
            expect(outcome(rows)).toMatchObject({
                counter: 6,
                root: top.toRoot,
                behind: false,
                // Never replayed: no head is built through them.
                corrupt: 0,
                leaves: 6,
            });
            expect(materialize(rows, headOf(top)).behind).toBe(false);
        }
    });

    it('serves a device the genuine chain, not a copy that ranks first but cannot reach genesis', () => {
        const genuine = historyOf(steps(4));
        // From counter 0 with a root nobody holds: its key sorts before every genuine row's.
        const copies = genuine.map(row => ({ ...unreachableCopy(row), fromCounter: 0 }));
        const { served } = outcome([...copies, ...genuine]);

        expect(served.map(link => link.auth_commit)).toEqual(
            genuine.map(row => row.authCommit).reverse(),
        );
    });

    it('takes another path into a state when the first one it tries is corrupt', () => {
        const genuine = historyOf(steps(5));
        const corrupt = genuine.slice(1).map(corruptPath);

        expect(outcome([...corrupt, ...genuine])).toMatchObject({
            counter: 5,
            root: genuine.at(-1)!.toRoot,
            leaves: 5,
        });
    });

    it('treats a change that cannot even be applied as corrupt, and builds through the genuine row', () => {
        const genuine = historyOf(steps(3));
        const unreadable: StoredLink = {
            ...genuine[1]!,
            authCommit: '00'.repeat(32),
            changes: [{ entryKey: genuine[1]!.changes[0]!.entryKey, leaf: { content: 'zz' } }],
        };

        expect(outcome([unreadable, ...genuine])).toMatchObject({
            counter: 3,
            root: genuine[2]!.toRoot,
            corrupt: 1,
        });
    });

    it('builds the same replica and serves the same chain whatever order the rows load in', () => {
        const shared = steps(3);
        const main = historyOf([...shared, ...steps(4)]);
        const fork = historyOf([...shared, ...steps(4)]).slice(3);
        const decoys = [
            ...main.map(unreachableCopy),
            ...main.slice(2).map(corruptPath),
            ...fork.map(unreachableCopy),
        ];
        const rows = [...main, ...fork, ...decoys];
        const expected = outcome(rows);

        for (let seed = 1; seed <= 40; seed++) {
            expect(outcome(shuffled(rows, seed))).toEqual(expected);
        }
        // A fork at the top: one of the two equally high heads, the same one every time.
        expect([main.at(-1)!.toRoot, fork.at(-1)!.toRoot]).toContain(expected.root);
    });

    it('counts the same corrupt rows whatever order the rows load in', () => {
        const genuine = historyOf(steps(4));
        // The same step and authorisation as a genuine row, with its change moved elsewhere: to a
        // device the two are one link, so only the content can order them.
        const rewritten = genuine.map(row => ({
            ...row,
            changes: [{ ...row.changes[0]!, entryKey: hex(32) }],
        }));
        const rows = [...genuine, ...rewritten];
        const expected = outcome(rows);

        expect(expected).toMatchObject({ counter: 4, root: genuine.at(-1)!.toRoot });
        for (let seed = 1; seed <= 20; seed++) {
            expect(outcome(shuffled(rows, seed)).corrupt).toBe(expected.corrupt);
        }
    });

    it('reads a root written in upper case as the same state', () => {
        const genuine = historyOf(steps(3));
        const upper = genuine.map(row => ({
            ...row,
            fromRoot: row.fromRoot?.toUpperCase() ?? null,
            toRoot: row.toRoot?.toUpperCase() ?? null,
        }));

        expect(outcome(upper)).toMatchObject({ counter: 3, root: genuine[2]!.toRoot });
    });

    it('keeps the dead branch of a fork for a device walking back along it', () => {
        const shared = steps(2);
        const main = historyOf([...shared, ...steps(3)]);
        const fork = historyOf([...shared, ...steps(1)]).slice(2);
        const replica = materialize([...main, ...fork]);
        const forkTop = fork.at(-1)!;

        expect(replica.head.counter).toBe(5);
        const walk = serveChain(replica.trie, forkTop.toCounter, toBytes(forkTop.toRoot!), 10);
        expect(walk.map(link => link.auth_commit)).toEqual([
            forkTop.authCommit,
            ...main
                .slice(0, 2)
                .map(row => row.authCommit)
                .reverse(),
        ]);
    });
});

describe('H3: the head chosen when none is asked for', () => {
    const revertTo = (target: StoredLink, from: { counter: number; root: string | null }) =>
        ({
            operation: 'revert',
            recoveredCounter: target.toCounter,
            fromCounter: from.counter,
            fromRoot: from.root,
            toCounter: from.counter + 1,
            toRoot: target.toRoot,
            authCommit: hex(32),
            wmSig: null,
            changes: [],
        }) satisfies StoredLink;

    it('is never a revert whose predecessor nobody holds', () => {
        const genuine = historyOf(steps(3));
        const forged = revertTo(genuine[1]!, { counter: 0xfffffffe, root: hex(32) });

        expect(outcome([...genuine, forged])).toMatchObject({
            counter: 3,
            root: genuine[2]!.toRoot,
            behind: false,
        });
    });

    it('builds that revert all the same when it is the head asked for', () => {
        // A WM head after data loss: the records the revert discarded are gone, and its target
        // still builds the tree.
        const genuine = historyOf(steps(3));
        const revert = revertTo(genuine[1]!, { counter: 3, root: hex(32) });

        expect(outcome([...genuine, revert], headOf(revert))).toMatchObject({
            counter: 4,
            root: genuine[1]!.toRoot,
            behind: false,
        });
    });

    it('is a revert made from the head the history reaches', () => {
        const genuine = historyOf(steps(3));
        const revert = revertTo(genuine[0]!, { counter: 3, root: genuine[2]!.toRoot });

        expect(outcome([...genuine, revert])).toMatchObject({
            counter: 4,
            root: genuine[0]!.toRoot,
            leaves: 1,
        });
    });
});

describe('H3: rows that do not lower the counter', () => {
    const loopsAt = (row: StoredLink): StoredLink[] => [
        // A self-loop at the state, and a row that climbs back down into it from above.
        {
            ...row,
            fromCounter: row.toCounter,
            fromRoot: row.toRoot,
            authCommit: hex(32),
            changes: [],
        },
        {
            ...row,
            fromCounter: row.toCounter + 3,
            fromRoot: hex(32),
            authCommit: hex(32),
            changes: [],
        },
    ];

    it('never builds or serves through them, and every walk back ends', () => {
        const genuine = historyOf(steps(4));
        const rows = [...genuine, ...genuine.flatMap(loopsAt)];
        const replica = materialize(rows);

        expect(replica.head.counter).toBe(4);
        expect(
            replica.trie.linksEndingAt(4, replica.head.root, Number.MAX_SAFE_INTEGER),
        ).toHaveLength(4);
        expect(replica.trie.forkPoint([4, replica.head.root], [2, headOf(genuine[1]!).root])).toBe(
            2,
        );
    });

    it('a self-loop is never followed, even by the unchosen default of the transition log', () => {
        const genuine = historyOf(steps(2));
        const trie = new WardTrie();
        for (const row of [...genuine, ...genuine.flatMap(loopsAt)]) {
            trie.record({
                fromCounter: row.fromCounter,
                fromRoot: row.fromRoot ? toBytes(row.fromRoot) : null,
                toCounter: row.toCounter,
                toRoot: row.toRoot ? toBytes(row.toRoot) : null,
                authCommit: toBytes(row.authCommit),
                operation: 'commit',
            });
        }

        expect(trie.linksEndingAt(2, toBytes(genuine[1]!.toRoot!), 1000)).toHaveLength(2);
    });
});

describe('H3: links a device refused this session', () => {
    it('serves another link into the same state first, and the refused one when it is the only one', () => {
        const genuine = historyOf(steps(3));
        const top = genuine.at(-1)!;
        // A copy that reaches genesis like the genuine row; only a device can tell them apart.
        const copy: StoredLink = { ...top, authCommit: hex(32) };
        const servedTop = (rows: StoredLink[], refused: Set<string>) => {
            const replica = materialize(rows, undefined, undefined, refused);

            return serveChain(replica.trie, 3, replica.head.root, 1)[0]!.auth_commit;
        };
        const keyOf = (row: StoredLink) => {
            const replica = materialize([row, ...genuine.slice(0, -1)]);

            return servedKey(replica.trie.links.find(link => link.toCounter === 3)!);
        };

        const first = servedTop([...genuine, copy], new Set());
        const firstRow = first === copy.authCommit ? copy : top;
        const otherRow = firstRow === copy ? top : copy;

        expect(servedTop([...genuine, copy], new Set([keyOf(firstRow)]))).toBe(otherRow.authCommit);
        // Both refused: the order among them is the content order again.
        expect(servedTop([...genuine, copy], new Set([keyOf(top), keyOf(copy)]))).toBe(first);
        // The only link into its state is still served, refused or not.
        expect(servedTop(genuine, new Set([keyOf(top)]))).toBe(top.authCommit);
    });

    it('builds the same tree with or without refusals', () => {
        const genuine = historyOf(steps(3));
        const copy: StoredLink = { ...genuine[2]!, authCommit: hex(32) };
        const refusedAll = new Set(
            materialize([...genuine, copy]).trie.links.map(link => servedKey(link)),
        );

        expect(materialize([...genuine, copy], undefined, undefined, refusedAll).head).toEqual(
            materialize([...genuine, copy]).head,
        );
    });
});

describe('H3: the cost of rows no head is built through', () => {
    it('replays only the chain it builds, however many unreachable copies are stored', () => {
        const genuine = historyOf(steps(40));
        const copies = Array.from({ length: 10 }, () => genuine.map(unreachableCopy)).flat();
        const set = jest.spyOn(WardTrie.prototype, 'set');
        try {
            const replica = materialize([...copies, ...genuine]);

            expect(replica.head.counter).toBe(40);
            expect(replica.corrupt).toBe(0);
            expect(set).toHaveBeenCalledTimes(40);
        } finally {
            set.mockRestore();
        }
    });
});
