import { type Link, TransitionLog } from './store';

const rootOf = (counter: number) =>
    counter === 0 ? null : Uint8Array.from({ length: 32 }, () => counter % 251);

const linkInto = (counter: number, fromCounter = counter - 1): Link => ({
    fromCounter,
    fromRoot: rootOf(fromCounter),
    toCounter: counter,
    toRoot: rootOf(counter),
    authCommit: new Uint8Array(32).fill(counter % 251),
    operation: 'commit',
});

/**
 * A chain 0 -> 1 -> ... -> length whose links count every read of the state they end at, which
 * is what indexing the log reads from each link.
 */
const countedChainOf = (length: number) => {
    const log = new TransitionLog();
    const reads = { count: 0 };
    for (let counter = 1; counter <= length; counter++) {
        log.record(
            new Proxy(linkInto(counter), {
                get(target, key, receiver) {
                    if (key === 'toRoot') reads.count++;

                    return Reflect.get(target, key, receiver);
                },
            }),
        );
    }

    return { log, reads };
};

describe('TransitionLog walks', () => {
    it('finds the fork point by indexing the log once, not once per step back', () => {
        for (const length of [200, 800]) {
            const { log, reads } = countedChainOf(length);

            expect(log.forkPoint([length, rootOf(length)], [0, null])).toBe(0);
            expect(reads.count).toBeLessThanOrEqual(length);
        }
    });

    it('serves a walk one link per request without indexing the log each time', () => {
        const length = 500;
        const { log, reads } = countedChainOf(length);
        for (let counter = length; counter > 0; counter--) {
            expect(log.linksEndingAt(counter, rootOf(counter), 1)).toHaveLength(1);
        }

        expect(reads.count).toBeLessThanOrEqual(length);
    });

    it('sees links recorded after an earlier walk', () => {
        const { log } = countedChainOf(3);
        expect(log.linksEndingAt(3, rootOf(3), 10)).toHaveLength(3);

        log.record(linkInto(4));

        expect(log.linksEndingAt(4, rootOf(4), 10)).toHaveLength(4);
    });

    it('takes a replaced log as a copy, indexed from the start', () => {
        const { log } = countedChainOf(4);
        expect(log.linksEndingAt(4, rootOf(4), 10)).toHaveLength(4);

        log.links = log.links.slice(0, 2);
        expect(log.linksEndingAt(4, rootOf(4), 10)).toHaveLength(0);
        expect(log.linksEndingAt(2, rootOf(2), 10)).toHaveLength(2);

        const replacement = [linkInto(1), linkInto(3, 1)];
        log.links = replacement;
        replacement.pop();
        expect(log.linksEndingAt(3, rootOf(3), 10).map(link => link.fromCounter)).toEqual([1, 0]);
    });

    it('keeps its own order when a chooser sorts what it is given', () => {
        const log = new TransitionLog();
        const older = { ...linkInto(3), authCommit: new Uint8Array(32).fill(1) };
        const newer = { ...linkInto(3), authCommit: new Uint8Array(32).fill(2) };
        log.record(older);
        log.record(newer);
        log.choose = candidates => (candidates as Link[]).reverse()[0];
        expect(log.linksEndingAt(3, rootOf(3), 1)).toEqual([newer]);

        log.choose = undefined;

        // Without a chooser the newest still wins: the chooser reversed a copy, not the index.
        expect(log.linksEndingAt(3, rootOf(3), 1)).toEqual([newer]);
    });

    it('stops where a chooser returns a link that does not end at the state', () => {
        const { log } = countedChainOf(3);
        const stray = linkInto(9, 2);
        log.choose = () => stray;

        expect(log.linksEndingAt(3, rootOf(3), 10)).toHaveLength(0);
        expect(log.forkPoint([3, rootOf(3)], [0, null])).toBeNull();
    });
});
