/**
 * How a wallet's store reads a ward from its history, without Evolu, so that a store kept as rows
 * in another process (`rowBackend.ts`) gives the same answer as `EvoluWardBackend`.
 */
import { toHex } from '@trezor/ward-core';

/** A value Evolu's history holds for one column of one record: `table`, `id`, `column`, `value`. */
export type HistoryEntry = Readonly<Record<string, unknown>>;

/**
 * The distinct bodies ever written to records of `table` that were ever assigned to `wardId`, in
 * the order of `entries`. A later write moving a record to another wallet does not drop it.
 */
export const bodiesFromHistory = (
    entries: readonly HistoryEntry[],
    table: string,
    wardId: string,
): string[] => {
    const records = new Map<string, { isOurs: boolean; bodies: Set<string> }>();
    for (const entry of entries) {
        if (entry.table !== table) continue;
        const key = entry.id instanceof Uint8Array ? toHex(entry.id) : String(entry.id);
        let record = records.get(key);
        if (!record) {
            record = { isOurs: false, bodies: new Set() };
            records.set(key, record);
        }
        if (entry.column === 'wardId' && entry.value === wardId) record.isOurs = true;
        if (entry.column === 'body' && typeof entry.value === 'string') {
            record.bodies.add(entry.value);
        }
    }

    return [...records.values()].filter(record => record.isOurs).flatMap(r => [...r.bodies]);
};
