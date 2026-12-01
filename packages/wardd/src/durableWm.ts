/**
 * The in-process dev WM, made durable the way `wmServer` is.
 *
 * ONE QUEUE FOR EVERY WALLET. Each `WardHost` serialises its own wallet, but they all share this
 * WM and its one state file, so the WM serialises itself: a predecessor check and its save never
 * interleave with another wallet's.
 *
 * NOTHING SIGNED LEAVES BEFORE IT IS SAVED. A call that changes a head returns only after the new
 * state is written, fsynced and renamed into place. If the save fails, the WM goes back to its last
 * saved state and the caller gets `WmUnavailable`, so the WM never hands out a head it does not
 * hold on disk -- after a crash it cannot accept a second, different step at the same counter.
 */
import { promises as fs } from 'fs';
import path from 'path';

import {
    type Attestation,
    type DevWm,
    type DevWmSnapshot,
    type WmClient,
    WmUnavailable,
} from '@trezor/ward-core';

/** Write, fsync, rename, then fsync the directory: a crash never leaves the register behind. */
export const snapshotFileSaver =
    (file: string) =>
    async (snap: DevWmSnapshot): Promise<void> => {
        const tmp = `${file}.tmp`;
        const handle = await fs.open(tmp, 'w', 0o600);
        try {
            await handle.writeFile(JSON.stringify(snap));
            await handle.sync();
        } finally {
            await handle.close();
        }
        await fs.rename(tmp, file);
        // Windows cannot open a directory to fsync it.
        if (process.platform !== 'win32') {
            const dir = await fs.open(path.dirname(file), 'r');
            try {
                await dir.sync();
            } finally {
                await dir.close();
            }
        }
    };

export class DurableWm implements WmClient {
    readonly pubkey: Uint8Array;
    private queue: Promise<unknown> = Promise.resolve();

    constructor(
        private readonly inner: DevWm,
        private readonly save: (snap: DevWmSnapshot) => Promise<void>,
        private readonly log: (line: string) => void = () => {},
    ) {
        this.pubkey = inner.pubkey;
    }

    private serial<T>(fn: () => Promise<T>): Promise<T> {
        const run = this.queue.then(fn, fn);
        this.queue = run.catch(() => {});

        return run;
    }

    /** Run a call that may change a head; return its result only once the change is saved. */
    private mutate<T>(what: string, fn: () => Promise<T>): Promise<T> {
        return this.serial(async () => {
            const before = this.inner.snapshot();
            const result = await fn();
            const after = this.inner.snapshot();
            if (JSON.stringify(after) !== JSON.stringify(before)) {
                try {
                    await this.save(after);
                } catch (e) {
                    this.inner.restore(before);
                    const reason = e instanceof Error ? e.message : String(e);
                    this.log(`[wm] ${what} NOT SAVED, back to the last saved state: ${reason}`);
                    throw new WmUnavailable(`it could not save its state (${reason})`);
                }
            }

            return result;
        });
    }

    enrol(wardId: Uint8Array, root: Uint8Array | null, headInitSig: Uint8Array): Promise<void> {
        return this.mutate('enrol', () => this.inner.enrol(wardId, root, headInitSig));
    }

    challenge(wardId: Uint8Array): Promise<Uint8Array> {
        return this.serial(() => this.inner.challenge(wardId));
    }

    openSession(wardId: Uint8Array, nonce: Uint8Array, proof: Uint8Array): Promise<Attestation> {
        return this.serial(() => this.inner.openSession(wardId, nonce, proof));
    }

    attest(wardId: Uint8Array, nonce: Uint8Array): Promise<Attestation> {
        return this.serial(() => this.inner.attest(wardId, nonce));
    }

    advance(step: Parameters<WmClient['advance']>[0]): ReturnType<WmClient['advance']> {
        return this.mutate('advance', () => this.inner.advance(step));
    }

    head(wardId: Uint8Array): Promise<{ counter: number; root: Uint8Array | null } | null> {
        return this.serial(() => this.inner.head(wardId));
    }
}
