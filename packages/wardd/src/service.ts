/**
 * wardd itself: one `WardHost` per wallet, and the backends they persist to.
 */
import { createHash } from 'crypto';
import { promises as fs } from 'fs';

import { toBytes, toHex } from '@trezor/ward-core';

import { InMemoryWardBackend, type WardBackend, loggingBackend } from './backend';
import { EvoluWardBackend } from './evoluBackend';
import { WardHost } from './host';

export interface WarddOptions {
    /** where SQLite files live; null keeps everything in memory */
    dataDir: string | null;
    /** an Evolu relay to replicate through */
    relayUrl?: string;
    /** the Quota Manager funding WARD owners on that relay (Suite Sync) */
    quotaManagerUrl?: string;
    /** in-memory backends instead of Evolu (tests, and `--memory`) */
    memory?: boolean;
    /** say what each replica stores (`--verbose`) */
    log?: (line: string) => void;
}

export class Wardd {
    private readonly hosts = new Map<string, Promise<WardHost>>();
    private readonly backends: WardBackend[] = [];

    private constructor(private readonly opts: WarddOptions) {}

    static async create(opts: WarddOptions): Promise<Wardd> {
        if (opts.dataDir !== null) await fs.mkdir(opts.dataDir, { recursive: true, mode: 0o700 });

        return new Wardd(opts);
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

                return new WardHost(toBytes(wardId), backend, log);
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

        return EvoluWardBackend.open({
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
