/**
 * The tree at a head, derived from the link log -- see `backend.ts` for why it is derived.
 */
import { sha256 } from '@noble/hashes/sha2.js';

import {
    EMPTY_ROOT,
    type Link,
    WardTrie,
    equalBytes,
    stateKey,
    toBytes,
    toHex,
} from '@trezor/ward-core';

import { type StoredLink, bytesOrNull, isStoredLink } from './backend';

export interface Head {
    counter: number;
    root: Uint8Array | null;
}

export interface Replica {
    /** leaves at `head`, and EVERY link held -- dead branches included, for chain walks */
    trie: WardTrie;
    head: Head;
    /** the head asked for is not one this replica can build: rows are missing */
    behind: boolean;
    /** stored rows LEFT OUT because they do not reproduce their own root */
    corrupt: number;
}

const sameRoot = (a: Uint8Array | null, b: Uint8Array | null) =>
    equalBytes(a ?? EMPTY_ROOT, b ?? EMPTY_ROOT);

/** A root as the logs show it: the empty tree by name, any other by its first bytes. */
const showRoot = (root: Uint8Array | null) =>
    !root || equalBytes(root, EMPTY_ROOT) ? 'empty' : `${toHex(root).slice(0, 12)}…`;

const GENESIS = stateKey(0, null);

/**
 * A link as a device sees it on the wire -- its step and its authorisation, nothing else. Two
 * rows with the same key are the same link to a device, whatever changes they carry.
 */
export const servedKey = (link: Link): string =>
    `${stateKey(link.fromCounter, link.fromRoot)}>${stateKey(link.toCounter, link.toRoot)}` +
    `/${toHex(link.authCommit)}`;

/**
 * What a row changes, as a short digest. It orders rows that make the same step with the same
 * authorisation but carry different changes -- a copy rewritten by a peer -- so which one is
 * replayed first does not depend on storage order either.
 */
const changesDigest = (row: StoredLink): string =>
    toHex(
        sha256(
            new TextEncoder().encode(
                JSON.stringify(
                    row.changes.map(change => [
                        change.entryKey.toLowerCase(),
                        change.leaf?.identity ?? null,
                        change.leaf?.content ?? null,
                    ]),
                ),
            ),
        ),
    ).slice(0, 32);

/**
 * The state a link's REPLAY starts from, or null if the link cannot be replayed. A commit applies
 * its changes to its predecessor; a revert rebuilds the tree of its target, `(recoveredCounter,
 * toRoot)`, while the history served to devices still records the transition from its
 * predecessor. Every such state lies below the link, so replay dependencies only go down.
 */
const replayFrom = (link: Link, row: StoredLink): Head | null => {
    if (link.fromCounter >= link.toCounter) return null;
    if (link.operation !== 'revert') return { counter: link.fromCounter, root: link.fromRoot };
    const target = row.recoveredCounter;
    if (
        target === undefined ||
        !Number.isInteger(target) ||
        target < 0 ||
        target > link.fromCounter ||
        link.toCounter !== link.fromCounter + 1 ||
        row.changes.length
    ) {
        return null;
    }

    return { counter: target, root: link.toRoot };
};

/** One attempt: the replica, or the first row on the chosen chain that is corrupt. */
const build = (
    links: readonly StoredLink[],
    want: Head | null | undefined,
    log: ((line: string) => void) | undefined,
    refused: ReadonlySet<string>,
): Omit<Replica, 'corrupt'> | { corrupt: StoredLink } => {
    const trie = new WardTrie();
    const stored = new Map<Link, StoredLink>();
    // The order among several links into one state comes from their content, never from the
    // order rows were stored or loaded in, so every host holding the same rows makes the same
    // choice. A link a device refused this session goes last.
    const rank = new Map<Link, string>();
    for (const row of links) {
        const link = trie.record(
            {
                fromCounter: row.fromCounter,
                fromRoot: bytesOrNull(row.fromRoot),
                toCounter: row.toCounter,
                toRoot: bytesOrNull(row.toRoot),
                authCommit: toBytes(row.authCommit),
                operation: row.operation,
            },
            row.wmSig ? toBytes(row.wmSig) : undefined,
        );
        stored.set(link, row);
        const key = servedKey(link);
        rank.set(link, `${refused.has(key) ? 1 : 0}${key}/${link.operation}/${changesDigest(row)}`);
    }
    const byRank = (a: Link, b: Link) => {
        const rankA = rank.get(a)!;
        const rankB = rank.get(b)!;
        if (rankA === rankB) return 0;

        return rankA < rankB ? -1 : 1;
    };

    // One pass up the counters. A state is buildable when some link into it replays from a
    // buildable state, and reachable when some link into it starts at a reachable state; genesis
    // is both. Every link lies above the state it depends on, so each state is settled before any
    // link above it is looked at. Per buildable state the best-ranked link that builds it is
    // kept, so a row whose predecessor nobody holds never hides a genuine path into that state.
    const ascending = trie.links.toSorted((a, b) => a.toCounter - b.toCounter || byRank(a, b));
    const builtBy = new Map<string, Link>();
    const reachable = new Set<string>([GENESIS]);
    const startsReachable = new Set<Link>();
    for (const link of ascending) {
        const into = stateKey(link.toCounter, link.toRoot);
        if (
            link.fromCounter < link.toCounter &&
            reachable.has(stateKey(link.fromCounter, link.fromRoot))
        ) {
            reachable.add(into);
            startsReachable.add(link);
        }
        const from = replayFrom(link, stored.get(link)!);
        if (!from || builtBy.has(into)) continue;
        const fromKey = stateKey(from.counter, from.root);
        if (fromKey === GENESIS || builtBy.has(fromKey)) builtBy.set(into, link);
    }

    // Serving a device's walk back prefers a link whose own history reaches genesis, then the
    // rank: one the device has not refused, then the content order.
    const isPreferred = (a: Link, b: Link) => {
        const reachesA = startsReachable.has(a);
        if (reachesA !== startsReachable.has(b)) return reachesA;

        return byRank(a, b) < 0;
    };
    trie.choose = candidates =>
        candidates.reduce<Link | undefined>(
            (best, link) => (!best || isPreferred(link, best) ? link : best),
            undefined,
        );

    const chainTo = (head: Head): Link[] | null => {
        const back: Link[] = [];
        let key = stateKey(head.counter, head.root);
        while (key !== GENESIS) {
            const link = builtBy.get(key);
            if (!link) return null;
            back.push(link);
            const from = replayFrom(link, stored.get(link)!)!;
            key = stateKey(from.counter, from.root);
        }

        return back.reverse();
    };

    let head: Head = { counter: 0, root: null };
    let chain: Link[] | null = want ? chainTo(want) : null;
    const behind = !!want && !chain;
    if (want && chain) {
        head = want;
    } else {
        // The highest state that builds AND whose own history reaches genesis; at one counter,
        // the one built by the best-ranked link. A revert builds from its target alone -- so a
        // host that lost the records it discarded can still build a head it is asked for -- but
        // nothing vouches for one chosen here: a revert whose predecessor nobody holds would
        // otherwise make any counter, up to 0xffffffff, the head.
        let best: Link | undefined;
        for (const link of builtBy.values()) {
            if (!reachable.has(stateKey(link.toCounter, link.toRoot))) continue;
            if (
                !best ||
                link.toCounter > best.toCounter ||
                (link.toCounter === best.toCounter && byRank(link, best) < 0)
            ) {
                best = link;
            }
        }
        if (best) head = { counter: best.toCounter, root: best.toRoot };
        chain = chainTo(head) ?? [];
    }

    if (log) {
        let source = ' (no WM head; highest buildable from genesis)';
        if (want)
            source = behind ? ' (the WM head cannot be built: rows missing)' : ' (the WM head)';
        log(
            `rebuild: ${links.length} stored transition(s); head #${head.counter}` +
                ` root=${showRoot(head.root)}${source}`,
        );
        // The walk back, as `chainTo` takes it: from the head, each link names the next state.
        for (const link of [...chain].reverse()) {
            const row = stored.get(link)!;
            log(
                `rebuild:   retrieved transition #${link.fromCounter} -> #${link.toCounter}` +
                    ` (${row.operation}, ${row.changes.length} entr${row.changes.length === 1 ? 'y' : 'ies'})` +
                    ` to root=${showRoot(link.toRoot)}`,
            );
        }
        log(`rebuild:   reached genesis: #0, empty tree`);
    }

    for (const link of chain) {
        const row = stored.get(link)!;
        log?.(`rebuild: applying #${link.fromCounter} -> #${link.toCounter}`);
        try {
            for (const change of row.changes) {
                const entryKey = toBytes(change.entryKey);
                if (change.leaf) trie.set(entryKey, change.leaf);
                else trie.remove(entryKey);
                log?.(
                    `rebuild:   entry=${change.entryKey.slice(0, 12)}… ` +
                        (change.leaf
                            ? `put content=${toBytes(change.leaf.content ?? '').length}B`
                            : 'delete'),
                );
            }
        } catch {
            // A change that cannot even be applied, such as a leaf that is not hex, is corrupt
            // like one that applies to the wrong root.
            return { corrupt: row };
        }
        log?.(
            `rebuild:   root=${showRoot(trie.root())} (${trie.size} leaves)` +
                (sameRoot(trie.root(), link.toRoot) ? ', matches the stored transition' : ''),
        );
        if (!sameRoot(trie.root(), link.toRoot)) return { corrupt: row };
    }
    trie.counter = head.counter;
    log?.(`rebuild: trie at #${head.counter}, root=${showRoot(trie.root())}, ${trie.size} leaves`);

    return { trie, head: { counter: head.counter, root: head.root }, behind };
};

/**
 * Build the replica at `want` (normally the WM's head). Without one, or when `want` cannot be
 * built, the highest head the log can build and whose history reaches genesis is used, and
 * `behind` says so.
 *
 * SEVERAL ROWS CAN END AT ONE STATE: forks, two reverts to one tree, or a copy of a genuine row
 * stored by a peer. Each is kept, and the walk back from the head goes through one that reaches
 * genesis, chosen by content (see `build`), so the same rows give the same replica on every host.
 *
 * EVERY STEP IS CHECKED against the root its link names: a row that does not reproduce its own
 * root is corrupt, and serving from it would only get the device to refuse later, for a reason
 * that no longer points here. SUCH A ROW IS LEFT OUT, not fatal: one bad row -- a peer's bug, a
 * damaged write -- must not stop this host serving every valid head. The rebuild starts again
 * without it, so another path into the same state is taken if there is one, the head falls back
 * to the next one that builds if not, and `corrupt` counts what was dropped. Rows are replicated
 * and append-only, so a dropped row is still there next time; it is dropped again.
 *
 * `refused` names links (`servedKey`) a device refused this session. They stay in the replica and
 * are still served when nothing else leads into their state, but go last wherever there is a
 * choice.
 */
export const materialize = (
    links: readonly StoredLink[],
    want?: Head | null,
    /** narrate the rebuild: the walk back to genesis, each step's entries, each root */
    log?: (line: string) => void,
    refused: ReadonlySet<string> = new Set(),
): Replica => {
    const dropped = new Set<StoredLink>();
    // Misshapen rows first: one that cannot even be read as a link is left out like a corrupt
    // one, whatever backend it came from (see `isStoredLink`).
    for (const row of links) {
        if (!isStoredLink(row)) {
            dropped.add(row);
            log?.('rebuild: LEAVING OUT a stored row that is not a well-formed link');
        }
    }
    for (;;) {
        const built = build(
            links.filter(row => !dropped.has(row)),
            want,
            log,
            refused,
        );
        if (!('corrupt' in built)) return { ...built, corrupt: dropped.size };
        dropped.add(built.corrupt);
        const { toCounter, toRoot } = built.corrupt;
        log?.(
            `rebuild: LEAVING OUT the stored link into #${toCounter} (root=${showRoot(bytesOrNull(toRoot))}): ` +
                'its changes do not reproduce its root; rebuilding without it',
        );
    }
};
