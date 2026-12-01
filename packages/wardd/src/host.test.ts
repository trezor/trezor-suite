/**
 * Every wardd conversation against the fake device, without a WARD Manager: flush (single and
 * batched), catch-up along the chain, a result minted on a stale head, and the replica refusing a
 * corrupt row or a step the device did not sign.
 */
import { toBytes, toHex } from '@trezor/ward-core';

import { InMemoryWardBackend, type StoredLink } from './backend';
import { type Device, WardHost } from './host';
import { materialize } from './replica';
import { Wardd } from './service';
import { FakeDevice, newWallet } from '../mocks/mockDevice';

const setup = async () => {
    const wardd = await Wardd.create({ dataDir: null, memory: true });
    const keys = newWallet();
    const a = new FakeDevice(keys);
    const host = await wardd.openStore({ wardId: toHex(a.wardId) });

    return { wardd, keys, a, host };
};

const headOf = async (host: WardHost) => {
    const s = await host.status();

    return { counter: s.counter, root: s.root };
};

describe('wardd conversations', () => {
    it('characterizes replica work for queued catch-up after its caller disconnects', async () => {
        const device = new FakeDevice();
        const backend = new InMemoryWardBackend();
        const load = jest.spyOn(backend, 'load');
        const host = new WardHost(device.wardId, backend);
        let releaseWallet = () => {};
        const hold = new Promise<void>(resolve => (releaseWallet = resolve));
        const running = host.exclusive(() => hold);
        const disconnected = new Error('the caller disconnected while queued');
        const queued = host.catchUp(() => Promise.reject(disconnected));
        expect(load).not.toHaveBeenCalled();

        releaseWallet();
        await Promise.all([running, expect(queued).rejects.toBe(disconnected)]);
        // Until queue cancellation is wired up, catch-up rebuilds before asking
        // for a device reply and discovering that its caller is gone.
        expect(load).toHaveBeenCalledTimes(1);
        await expect(host.status()).resolves.toMatchObject({ counter: 0 });
    });

    it('catches the device up at genesis, and it persists the head', async () => {
        const { a, host } = await setup();
        await expect(host.sync(a.call)).resolves.toMatchObject({ counter: 0, how: 'catchUp' });
        expect(a.stored).toBe(true);
    });

    it('flushes one change per transition, and the device ends where the replica does', async () => {
        const { a, host } = await setup();
        a.enqueue('alice', 'bc1q-alice');
        a.enqueue('bob', 'bc1q-bob');
        const r = await host.flush(a.call);
        expect(r).toMatchObject({ counter: 2, published: 2, remaining: 0 });
        // the device's STORED head moved, and its queue settled
        expect(a.queue).toHaveLength(0);
        expect(a.head.counter).toBe(2);
        expect(r.root).toBe(toHex(a.head.root));
        expect((await host.replica()).trie.size).toBe(2);
    });

    it('updates and deletes through the same path', async () => {
        const { a, host } = await setup();
        a.enqueue('alice', 'v1');
        a.enqueue('bob', 'v1');
        await host.flush(a.call);
        a.enqueue('alice', 'v2');
        a.enqueue('bob', null);
        const r = await host.flush(a.call);
        expect(r).toMatchObject({ counter: 4, published: 2 });
        expect((await host.replica()).trie.size).toBe(1);
        expect(r.root).toBe(toHex(a.head.root));
    });

    it('adding and then deleting an entry leaves the root from before the add', async () => {
        const { a, host } = await setup();
        a.enqueue('alice', 'v1');
        a.enqueue('bob', 'v1');
        await host.flush(a.call);
        const before = (await host.status()).root;

        a.enqueue('temp', 'short-lived');
        await host.flush(a.call);
        expect((await host.status()).root).not.toBe(before);
        a.enqueue('temp', null);
        const r = await host.flush(a.call);

        expect(r).toMatchObject({ counter: 4, root: before });
        expect(toHex(a.head.root)).toBe(before);
        // and the replica rebuilt from every stored row, the add and the delete included
        const links = await (host as unknown as { backend: InMemoryWardBackend }).backend.load();
        expect(links).toHaveLength(4);
        expect(toHex(materialize(links).trie.root()!)).toBe(before);
    });

    it('folds a batch into ONE transition, stored as one link', async () => {
        const { a, host } = await setup();
        for (const name of ['a', 'b', 'c']) a.enqueue(name, `addr-${name}`);
        const r = await host.flush(a.call, { maxBatch: 8 });
        expect(r).toMatchObject({ counter: 3, published: 1, remaining: 0 });
        const { trie } = await host.replica();
        expect(trie.size).toBe(3);
        expect(trie.links).toHaveLength(1);
        expect(trie.links[0]).toMatchObject({ fromCounter: 0, toCounter: 3 });
    });

    it('brings a second device several steps behind up along the chain, persisted', async () => {
        const { keys, a, host } = await setup();
        for (const name of ['a', 'b', 'c']) a.enqueue(name, name);
        await host.flush(a.call);
        const b = new FakeDevice(keys);
        await expect(host.sync(b.call)).resolves.toMatchObject({ counter: 3, how: 'catchUp' });
        expect(b.head).toEqual(a.head);
        expect(b.stored).toBe(true);
    });

    it('refuses a result minted on a head that has since moved, and stores nothing of it', async () => {
        const { keys, a, host } = await setup();
        const b = new FakeDevice(keys);
        await host.sync(a.call);
        await host.sync(b.call);
        // b mints a change against counter 0 but has not published it...
        b.enqueue('loser', 'b');
        let reply = await b.call({ name: 'WardFlushQueue', message: {} });
        while (reply.name === 'WardEntryRequest') {
            reply = await b.call({
                name: 'WardEntryAck',
                message: (await host.serveEntry(reply.message as never)) as never,
            });
        }
        // ...while a publishes first
        a.enqueue('winner', 'a');
        await host.flush(a.call);
        await expect(host.applyResult(reply.message as never)).rejects.toMatchObject({
            code: 'wm_conflict',
        });
        expect(await headOf(host)).toEqual({ counter: 1, root: toHex(a.head.root) });
        expect((await host.replica()).trie.links).toHaveLength(1);
        // b catches up onto the winner, and its change is still queued to be re-derived
        await expect(host.flush(b.call)).resolves.toMatchObject({ counter: 2, published: 1 });
    });

    it('turns a device refusal into device_failure', async () => {
        const { a, host } = await setup();
        await host.sync(a.call);
        const refusing = (m: { name: string }) =>
            m.name === 'WardCatchUp'
                ? Promise.resolve({ name: 'Failure', message: { message: 'no' } })
                : a.call(m as never);
        await expect(host.sync(refusing)).rejects.toMatchObject({ code: 'device_failure' });
    });
});

describe('a failed append', () => {
    it('stores nothing and releases the wallet', async () => {
        const a = new FakeDevice();
        const failing = new InMemoryWardBackend();
        let fail = true;
        const append = failing.append.bind(failing);
        failing.append = link =>
            fail ? Promise.reject(new Error('the write failed')) : append(link);
        const host = new WardHost(a.wardId, failing);
        a.enqueue('alice', '1');
        await expect(host.flush(a.call)).rejects.toThrow('the write failed');
        // AND THE LOCK IS FREE: the next call runs rather than waiting on the failed one
        await expect(host.status()).resolves.toMatchObject({ counter: 0 });
        // once writes work again, the change -- still queued on the device -- goes through
        fail = false;
        await expect(host.flush(a.call)).resolves.toMatchObject({ counter: 1, published: 1 });
    });
});

describe('the replica', () => {
    /** `link` with its one change moved to another path: the same root claimed, not reproduced */
    const corrupted = (link: StoredLink): StoredLink => ({
        ...link,
        changes: [{ ...link.changes[0]!, entryKey: toHex(new Uint8Array(32).fill(9)) }],
    });

    it('leaves out a stored link that does not reproduce its own root, and says so', async () => {
        const { a, host } = await setup();
        a.enqueue('x', '1');
        await host.flush(a.call);
        const links = await (host as unknown as { backend: InMemoryWardBackend }).backend.load();
        const forged = corrupted(links[0]!);
        const lines: string[] = [];

        const r = materialize([forged], { counter: 1, root: toBytes(forged.toRoot!) }, line =>
            lines.push(line),
        );
        // the head asked for cannot be built without it: genesis, and the replica says why
        expect(r).toMatchObject({ behind: true, corrupt: 1, head: { counter: 0, root: null } });
        expect(r.trie.links).toHaveLength(0);
        expect(lines.some(l => l.includes('LEAVING OUT the stored link into #1'))).toBe(true);
    });

    it('falls back to the highest head that still builds, past a corrupt row', async () => {
        const { a, host } = await setup();
        a.enqueue('x', '1');
        a.enqueue('y', '2');
        await host.flush(a.call);
        const links = await (host as unknown as { backend: InMemoryWardBackend }).backend.load();
        const top = links.find(l => l.toCounter === 2)!;
        const rest = links.filter(l => l !== top);

        const r = materialize([...rest, corrupted(top)]);
        expect(r).toMatchObject({ behind: false, corrupt: 1, head: { counter: 1 } });
        expect(r.trie.size).toBe(1);
    });

    it("narrates a rebuild: the walk back to genesis, each step's entries, each root", async () => {
        const { a, host } = await setup();
        a.enqueue('x', '1');
        a.enqueue('y', '2');
        await host.flush(a.call);
        const links = await (host as unknown as { backend: InMemoryWardBackend }).backend.load();
        const { head } = await host.replica();
        const lines: string[] = [];
        materialize(links, head, line => lines.push(line));
        const text = lines.join('\n');
        // newest first on the way back, oldest first on the way forward
        expect(text.indexOf('retrieved transition #1 -> #2')).toBeLessThan(
            text.indexOf('retrieved transition #0 -> #1'),
        );
        expect(text).toContain('reached genesis');
        expect(text.indexOf('applying #0 -> #1')).toBeLessThan(text.indexOf('applying #1 -> #2'));
        expect(lines.filter(l => l.includes('entry=')).length).toBe(2);
        expect(lines.filter(l => l.includes('matches the stored transition')).length).toBe(2);
        expect(lines[lines.length - 1]).toBe(
            `rebuild: trie at #2, root=${toHex(head.root!).slice(0, 12)}…, 2 leaves`,
        );
    });

    it('says when the head asked for cannot be built', () => {
        const r = materialize([], { counter: 5, root: new Uint8Array(32).fill(1) });
        expect(r).toMatchObject({ behind: true, head: { counter: 0, root: null } });
    });
});

describe("the device's step signature, the only authority without a WM", () => {
    it("refuses to store a step this wallet's device did not sign", async () => {
        const { a, host } = await setup();
        a.enqueue('alice', 'v1');
        // a caller holding the token, handing wardd a step under a signature of its own
        const forging: Device = async m => {
            const reply = await a.call(m);
            if (reply.name !== 'WardFlushQueueAck') return reply;

            return { ...reply, message: { ...reply.message, wm_sig: '00'.repeat(64) } };
        };

        await expect(host.flush(forging)).rejects.toEqual(
            expect.objectContaining({ code: 'bad_request' }),
        );
        expect(await host.storedLinks()).toHaveLength(0);
    });

    it('leaves out a stored row without the signature, as a row another host wrote', async () => {
        const { a, host } = await setup();
        a.enqueue('alice', 'v1');
        await host.flush(a.call);
        const { backend } = host as unknown as { backend: InMemoryWardBackend };
        const [row] = await backend.load();
        await backend.append({ ...row!, wmSig: null, authCommit: '11'.repeat(32) });
        await expect(host.status()).resolves.toMatchObject({ counter: 1, corrupt: 1 });
    });
});
