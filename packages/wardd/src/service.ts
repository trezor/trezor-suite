/**
 * wardd itself: one `WardHost` per wallet, the backends they persist to, and the WM they share.
 */
import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

import { DevWm, type DevWmSnapshot, type WmClient, toBytes, toHex } from '@trezor/ward-core';

import { InMemoryWardBackend, type WardBackend, loggingBackend } from './backend';
import { DurableWm, snapshotFileSaver } from './durableWm';
import { RecoveringWardBackend } from './evoluBackend';
import { WardHost } from './host';

export interface WarddOptions {
    /** where SQLite files and the dev WM's state live; null keeps everything in memory */
    dataDir: string | null;
    /** an Evolu relay to replicate through */
    relayUrl?: string;
    /** the Quota Manager funding WARD owners on that relay (Suite Sync) */
    quotaManagerUrl?: string;
    /** in-memory backends instead of Evolu (tests, and `--memory`) */
    memory?: boolean;
    /** the WM; the persisted in-process dev WM if omitted */
    wm?: WmClient;
    /**
     * Run WITHOUT a WM, for firmware built `--ward-without-wm` (the MVP): a sync is a catch-up the
     * device persists, and a write is stored without a WM's say. Excludes `wm`.
     */
    withoutWm?: boolean;
    /** say what each replica stores (`--verbose`) */
    log?: (line: string) => void;
    /** roll a WM whose register went back forward, through the device; on unless false */
    rollForward?: boolean;
}

const DEV_WM_FILE = 'dev-wm.json';

export class Wardd {
    private readonly hosts = new Map<string, Promise<WardHost>>();
    private readonly backends: WardBackend[] = [];

    private constructor(
        private readonly opts: WarddOptions,
        readonly wm: WmClient | null,
        private readonly persistWm: () => Promise<void>,
    ) {}

    static async create(opts: WarddOptions): Promise<Wardd> {
        if (opts.withoutWm) {
            if (opts.wm) throw new Error('a wardd without a WM cannot also be given one');

            return new Wardd(opts, null, () => Promise.resolve());
        }
        if (opts.wm) return new Wardd(opts, opts.wm, () => Promise.resolve());
        const dev = new DevWm();
        if (opts.dataDir === null) return new Wardd(opts, dev, () => Promise.resolve());
        await fs.mkdir(opts.dataDir, { recursive: true, mode: 0o700 });
        const file = path.join(opts.dataDir, DEV_WM_FILE);
        try {
            dev.restore(JSON.parse(await fs.readFile(file, 'utf8')) as DevWmSnapshot);
        } catch (e) {
            if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
        }

        // SAVED BEFORE IT SIGNS: the wrapper saves each head change before handing out the
        // acceptance, one wallet at a time, so `persistWm` has nothing left to do.
        return new Wardd(opts, new DurableWm(dev, snapshotFileSaver(file), opts.log), () =>
            Promise.resolve(),
        );
    }

    /**
     * Open (or return the already-open) host for a wallet.
     *
     * KEYED BY THE CREDENTIAL TOO, not by the public wardId alone: a cached store is handed only to
     * a caller presenting the same WARD owner secret that opened it. Otherwise the first opener --
     * with a wrong secret, or none -- would decide which Evolu owner every later caller's writes go
     * to, and anyone knowing the wardId could drive a store opened by someone else.
     */
    openStore(params: { wardId: string; wardOwnerSecret?: string }): Promise<WardHost> {
        const wardId = toHex(toBytes(params.wardId));
        const credential = params.wardOwnerSecret
            ? createHash('sha256').update(params.wardOwnerSecret.toLowerCase()).digest('hex')
            : 'none';
        const key = `${wardId}:${credential}`;
        let host = this.hosts.get(key);
        if (!host) {
            host = this.openBackend(params).then(opened => {
                const { log } = this.opts;
                const backend = log ? loggingBackend(opened, log) : opened;
                this.backends.push(backend);

                return new WardHost(toBytes(wardId), backend, this.wm, this.persistWm, log, {
                    rollForward: this.opts.rollForward,
                });
            });
            this.hosts.set(key, host);
            host.catch(() => this.hosts.delete(key));
        }

        return host;
    }

    private openBackend(params: {
        wardId: string;
        wardOwnerSecret?: string;
    }): Promise<WardBackend> {
        if (this.opts.memory) return Promise.resolve(new InMemoryWardBackend());
        if (!params.wardOwnerSecret) {
            return Promise.reject(new Error('openStore needs the WARD owner secret'));
        }

        return RecoveringWardBackend.openEvolu({
            wardId: toBytes(params.wardId),
            wardOwnerSecret: params.wardOwnerSecret,
            dataDir: this.opts.dataDir,
            relayUrl: this.opts.relayUrl,
            quotaManagerUrl: this.opts.quotaManagerUrl,
        });
    }

    async close(): Promise<void> {
        await Promise.all(this.backends.map(b => b.close()));
        this.hosts.clear();
    }
}
