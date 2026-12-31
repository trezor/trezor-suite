/**
 * A device refuses a link this host served (H5).
 *
 * A host cannot check a link's authorisation; only a device can. A copy of a genuine row with a
 * forged authorisation rebuilds the same tree and, without a WM, carries the genuine row's device
 * signature, which covers only the step. These pin that the host then serves another link into the
 * same state and syncs, and that it remembers the refusal in memory only: nothing is stored, and a
 * restarted wardd has forgotten it.
 */
import { DevWm } from '@trezor/ward-core';

import { InMemoryWardBackend, type StoredLink } from './backend';
import { WardHost } from './host';
import { FakeDevice, newWallet } from '../mocks/mockDevice';

describe('H5: a device refuses a link the host served', () => {
    /** A wallet whose first device wrote three entries, one transition each. */
    const walletWithHistory = async (opts: { wm: boolean }) => {
        const keys = newWallet();
        const writer = new FakeDevice(keys, opts);
        const backend = new InMemoryWardBackend();
        const host = new WardHost(writer.wardId, backend, opts.wm ? new DevWm() : null);
        for (const name of ['alice', 'bob', 'carol']) {
            writer.enqueue(name, `${name}-address`);
            await host.flush(writer.call);
        }
        expect(writer.head.counter).toBe(3);

        return { keys, backend, host };
    };

    /**
     * What a peer holding the owner key can store: a genuine row with a forged authorisation. It
     * carries the genuine row's changes, so it rebuilds the same tree, and its device signature,
     * which covers only the step, so it passes a host's check too. Only a device can tell.
     * Ranked first, so the host serves it before the genuine row.
     */
    const forgedCopy = async (backend: InMemoryWardBackend, counter: number) => {
        const genuine = (await backend.load()).find(row => row.toCounter === counter)!;
        const copy: StoredLink = { ...genuine, authCommit: '00'.repeat(32) };
        await backend.append(copy);

        return copy;
    };

    for (const wm of [false, true]) {
        const mode = wm ? 'with a WM' : 'without a WM';

        it(`${mode}: is served another link into the same state, and syncs`, async () => {
            const { keys, backend, host } = await walletWithHistory({ wm });
            await forgedCopy(backend, 3);
            const stored = (await backend.load()).length;

            const reader = new FakeDevice(keys, { wm });
            await expect(host.sync(reader.call)).resolves.toMatchObject({ counter: 3 });
            expect(reader.head.counter).toBe(3);
            expect(await host.status()).toMatchObject({ counter: 3, refused: 1, corrupt: 0 });
            // Nothing was written: the forged row stays stored, for every other host to judge.
            expect(await backend.load()).toHaveLength(stored);
        });

        it(`${mode}: finds the refused link inside a longer ack`, async () => {
            const { keys, backend, host } = await walletWithHistory({ wm });
            // Below the head: a device walking back from genesis gets it in an ack of three.
            await forgedCopy(backend, 1);

            const reader = new FakeDevice(keys, { wm });
            await expect(host.sync(reader.call)).resolves.toMatchObject({ counter: 3 });
            expect(await host.status()).toMatchObject({ refused: 1 });
        });
    }

    it('fails as before when the refused link is the only one into its state', async () => {
        const { keys, backend } = await walletWithHistory({ wm: false });
        const rows = await backend.load();
        const only = new InMemoryWardBackend();
        for (const row of rows) {
            await only.append(row.toCounter === 3 ? { ...row, authCommit: '00'.repeat(32) } : row);
        }
        const reader = new FakeDevice(keys, { wm: false });
        const host = new WardHost(reader.wardId, only, null);

        await expect(host.sync(reader.call)).rejects.toEqual(
            expect.objectContaining({ code: 'device_failure' }),
        );
        expect(await host.status()).toMatchObject({ refused: 0 });
    });

    it('forgets every refusal when wardd restarts, and finds the link again', async () => {
        const { keys, backend, host } = await walletWithHistory({ wm: false });
        await forgedCopy(backend, 2);
        await host.sync(new FakeDevice(keys, { wm: false }).call);
        expect(await host.status()).toMatchObject({ refused: 1 });

        const reader = new FakeDevice(keys, { wm: false });
        const restarted = new WardHost(reader.wardId, backend, null);
        expect(await restarted.status()).toMatchObject({ refused: 0 });
        await expect(restarted.sync(reader.call)).resolves.toMatchObject({ counter: 3 });
        expect(await restarted.status()).toMatchObject({ refused: 1 });
    });
});
