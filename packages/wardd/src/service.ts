// wardd itself: one store per wallet and credential.
import { createHash } from 'crypto';

import { type RelayErrorCode, type RelayMessage, toBytes, toHex } from '@trezor/ward-core';

type Json = Record<string, any>;

/** The client's device, for one conversation: send a message, await its reply. */
export type Device = (message: RelayMessage) => Promise<RelayMessage>;

export class RelayFailure extends Error {
    constructor(
        readonly code: RelayErrorCode,
        message: string,
    ) {
        super(message);
        this.name = 'RelayFailure';
    }
}

export const expectReply = (reply: RelayMessage, ...names: string[]): Json => {
    if (reply.name === 'Failure') {
        throw new RelayFailure(
            'device_failure',
            String((reply.message as Json).message ?? 'the device refused'),
        );
    }
    if (!names.includes(reply.name)) {
        throw new RelayFailure('device_failure', `unexpected ${reply.name}; wanted ${names}`);
    }

    return reply.message;
};

/** A wallet's store, as the relay's wallet calls reach it. Calls run one at a time. */
export interface WardStore {
    status(): Promise<{ counter: number; root: string | null }>;
    serveEntry(request: Json, staged?: readonly [string, string][]): Promise<Json>;
    applyResult(result: Json): Promise<{ counter: number; root: string | null }>;
    /** The recorded transitions ending at a state, newest first: a device's WardChainRequest. */
    serveChain(toCounter: number, toRoot: string | null, limit: number): Promise<Json[]>;
}

export interface WarddOptions {
    openStore(wallet: { wardId: string; wardOwnerSecret?: string }): Promise<WardStore>;
}

export class Wardd {
    private readonly stores = new Map<string, Promise<WardStore>>();

    private constructor(private readonly opts: WarddOptions) {}

    static create(opts: WarddOptions): Promise<Wardd> {
        return Promise.resolve(new Wardd(opts));
    }

    // Keyed by the credential too: knowing the public wardId must not reach another's store.
    openStore(params: { wardId: string; wardOwnerSecret?: string }): Promise<WardStore> {
        const wardId = toHex(toBytes(params.wardId));
        const credential = params.wardOwnerSecret
            ? createHash('sha256').update(params.wardOwnerSecret.toLowerCase()).digest('hex')
            : 'none';
        const key = `${wardId}:${credential}`;
        let store = this.stores.get(key);
        if (!store) {
            store = this.opts.openStore({ wardId, wardOwnerSecret: params.wardOwnerSecret });
            this.stores.set(key, store);
            store.catch(() => this.stores.delete(key));
        }

        return store;
    }

    close(): Promise<void> {
        this.stores.clear();

        return Promise.resolve();
    }
}
