/**
 * A wallet's store kept as rows by another process, such as the application wardd runs in. Links
 * and attestations map to rows exactly as `EvoluWardBackend` maps them, so a replica written either
 * way holds the same rows, and a ward is read from the rows' history as `EvoluWardBackend` reads
 * it, so both give the same answer.
 */
import { toHex } from '@trezor/ward-core';

import {
    type StoredAttestation,
    type StoredLink,
    type WardBackend,
    attestationId,
    isStoredLink,
    linkId,
} from './backend';
import { bodiesFromHistory } from './storeHistory';

export type WardRowTable = 'wardLink' | 'wardAttestation';

export type WardRow = {
    table: WardRowTable;
    /** `linkId` of a link, `attestationId` of an attestation */
    rowKey: string;
    toCounter: number;
    /** the record as JSON */
    body: string;
};

/**
 * One value written to a row's `body` or `wardId`, as the holder's history keeps it. Only string
 * values: no other value can name a wallet or be a record's body.
 */
export type WardRowHistoryEntry = {
    /** The row's id, the same string for every value written to that row. */
    id: string;
    column: 'body' | 'wardId';
    value: string;
};

/** A wallet's rows, held elsewhere. */
export type WardRowStore = {
    /**
     * Every value ever written to the `body` and `wardId` of a row of `table`, oldest first, for
     * every wallet of the owner: a row since rewritten, marked deleted or moved to another wallet
     * still has what was written to it before.
     */
    history(table: WardRowTable): Promise<WardRowHistoryEntry[]>;
    /** Stores the row under its key, replacing or restoring what it held; resolves once durable. */
    upsert(row: WardRow): Promise<void>;
    close(): Promise<void>;
};

/** A body that is not JSON is a peer's broken row: left out, as `EvoluWardBackend` leaves it. */
const parseBodies = (bodies: string[]): unknown[] =>
    bodies.flatMap(body => {
        try {
            return [JSON.parse(body) as unknown];
        } catch {
            return [];
        }
    });

/** `wardId` is the wallet the store holds rows for; its rows name it in hex, as wardd's do. */
export const createRowWardBackend = (store: WardRowStore, wardId: Uint8Array): WardBackend => {
    const wardIdHex = toHex(wardId);

    // Every body a row of this wallet ever held, as `EvoluWardBackend` reads its history: any
    // holder of the owner key can rewrite a row, mark it deleted or move it to another wallet,
    // and the genuine record must still load on every host. The replica chooses among them.
    const loadBodies = async (table: WardRowTable) =>
        parseBodies(
            bodiesFromHistory(
                (await store.history(table)).map(entry => ({ table, ...entry })),
                table,
                wardIdHex,
            ),
        );

    return {
        load: async () => (await loadBodies('wardLink')).filter(isStoredLink),
        append: (link: StoredLink) =>
            store.upsert({
                table: 'wardLink',
                rowKey: linkId(link),
                toCounter: link.toCounter,
                body: JSON.stringify(link),
            }),
        // Only objects, as in `EvoluWardBackend`: the host verifies each attestation before it
        // relies on one.
        loadAttestations: async () =>
            (await loadBodies('wardAttestation')).filter(
                (body): body is StoredAttestation => typeof body === 'object' && body !== null,
            ),
        appendAttestation: (attestation: StoredAttestation) =>
            store.upsert({
                table: 'wardAttestation',
                rowKey: attestationId(attestation),
                toCounter: attestation.toCounter,
                body: JSON.stringify(attestation),
            }),
        close: () => store.close(),
    };
};
