import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';

import { type DevWm, type DevWmSnapshot, WmUnavailable } from '@trezor/ward-core';

import { DurableWm, snapshotFileSaver } from '../durableWm';

/** Just enough of DevWm: `enrol` puts a head in the snapshot, after a tick. */
const fakeInner = () => {
    let heads: DevWmSnapshot['heads'] = {};
    const inner = {
        pubkey: new Uint8Array(32),
        snapshot: (): DevWmSnapshot => ({ heads: { ...heads } }),
        restore: (snap: DevWmSnapshot) => {
            heads = { ...snap.heads };

            return inner;
        },
        enrol: async (wardId: Uint8Array) => {
            await new Promise(resolve => setTimeout(resolve, 1));
            heads[String(wardId[0])] = { fromCounter: 0, fromRoot: '', counter: 0, root: '' };
        },
        head: (wardId: Uint8Array) =>
            Promise.resolve(heads[String(wardId[0])] ? { counter: 0, root: null } : null),
    };

    return inner as unknown as DevWm;
};

describe('DurableWm', () => {
    it('returns only after the change is saved, and never runs two saves at once', async () => {
        let inFlight = 0;
        let overlapped = false;
        const saved: number[] = [];
        const wm = new DurableWm(fakeInner(), async snap => {
            inFlight++;
            if (inFlight > 1) overlapped = true;
            await new Promise(resolve => setTimeout(resolve, 5));
            saved.push(Object.keys(snap.heads).length);
            inFlight--;
        });
        const wallets = [1, 2, 3, 4, 5].map(i => new Uint8Array([i]));
        await Promise.all(wallets.map(w => wm.enrol(w, null, new Uint8Array())));
        expect(overlapped).toBe(false);
        expect(saved).toEqual([1, 2, 3, 4, 5]);
    });

    it('goes back to its last saved state when a save fails', async () => {
        const wm = new DurableWm(fakeInner(), () => Promise.reject(new Error('disk full')));
        await expect(wm.enrol(new Uint8Array([1]), null, new Uint8Array())).rejects.toBeInstanceOf(
            WmUnavailable,
        );
        expect(await wm.head(new Uint8Array([1]))).toBeNull();
    });

    it('saves to one file from many wallets at once without losing a write', async () => {
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'wardd-durable-'));
        const file = path.join(dir, 'dev-wm.json');
        const wm = new DurableWm(fakeInner(), snapshotFileSaver(file));
        const wallets = Array.from({ length: 20 }, (_, i) => new Uint8Array([i]));
        await Promise.all(wallets.map(w => wm.enrol(w, null, new Uint8Array())));
        const onDisk = JSON.parse(await fs.readFile(file, 'utf8')) as DevWmSnapshot;
        expect(Object.keys(onDisk.heads)).toHaveLength(20);
        await fs.rm(dir, { recursive: true });
    });
});
