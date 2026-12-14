import { parseNdjson } from '@trezor/perf-e2e/src/store';
import type { PerfIndexRow } from '@trezor/perf-e2e/src/store';

import type { DashboardParams } from './params';

/** Rows come from a bucket, not from our writer alone: any field may be missing. */
export type StoredRow = Omit<Partial<PerfIndexRow>, 'metrics'> & {
    metrics?: Record<string, number | null>;
};

/** A pull request keeps one index of every run of it, beside the branch indexes. */
export const indexUrl = ({ platform, branch, pr }: Omit<DashboardParams, 'metric'>): string =>
    pr
        ? `../index/${encodeURIComponent(platform)}/pr/${pr}/index.ndjson`
        : `../index/${encodeURIComponent(platform)}/${branch.replace(/\//g, '__')}/index.ndjson`;

/** A line that cannot be parsed is dropped, and a missing or unreadable index reads as empty. */
export const loadRows = async (url: string): Promise<StoredRow[]> => {
    try {
        const response = await fetch(url);

        return response.ok ? parseNdjson(await response.text()) : [];
    } catch {
        return [];
    }
};

export const metricsOf = (rows: readonly StoredRow[]): string[] =>
    [...new Set(rows.flatMap(row => Object.keys(row.metrics ?? {})))].sort();
