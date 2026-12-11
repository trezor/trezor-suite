import type { StoredRow } from './history';

export type Point = {
    value: number | null;
    commitId: string;
    run: string;
    profiled: boolean;
};

export type LatestValue = {
    metric: string;
    value: number | null | undefined;
    /** Only `lh:` numbers exist traced by nature; any other traced number must say so. */
    profiled: boolean;
    blob?: StoredRow['blob'];
};

export type CardModel = {
    name: string;
    points: Point[];
    meta: string;
    latest: LatestValue[];
};

const scenarioKey = (row: StoredRow): string =>
    row.variant ? `${row.scenario} [${row.variant}]` : (row.scenario ?? '');

const isTraced = (row: StoredRow): boolean => row.profiled === true;

/**
 * The desktop nightly measures a scenario traced and again untraced in one run; one point per run,
 * the untraced one, keeps the trend from zig-zagging between them. Only for a metric the untraced
 * row carries: `lh:` numbers exist only traced. An untraced row without the metric gives way to the
 * traced one that has it.
 */
const replacedRows = (rows: readonly StoredRow[], metric: string) => {
    const runKey = (row: StoredRow) => `${row.run}\u0000${scenarioKey(row)}`;
    const runsWith = (traced: boolean) =>
        new Set(
            rows
                .filter(row => isTraced(row) === traced && row.metrics?.[metric] != null)
                .map(runKey),
        );
    const untracedRuns = runsWith(false);
    const tracedRuns = runsWith(true);

    return (row: StoredRow): boolean =>
        isTraced(row)
            ? untracedRuns.has(runKey(row))
            : row.metrics?.[metric] == null && tracedRuns.has(runKey(row));
};

/**
 * The latest run may have a traced and an untraced row: the table shows the untraced number unless
 * only the traced row has a value, each linked to its own artifact.
 */
const latestValues = (latest: readonly StoredRow[]): LatestValue[] => {
    const sourceOf = new Map<string, StoredRow>();

    for (const row of latest) {
        for (const [metric, value] of Object.entries(row.metrics ?? {})) {
            if (value != null || sourceOf.get(metric)?.metrics?.[metric] == null) {
                sourceOf.set(metric, row);
            }
        }
    }

    return [...sourceOf.keys()].sort().flatMap(metric => {
        const row = sourceOf.get(metric);

        return row
            ? [
                  {
                      metric,
                      value: row.metrics?.[metric],
                      profiled: isTraced(row) && !metric.startsWith('lh:'),
                      blob: row.blob,
                  },
              ]
            : [];
    });
};

const toCard = (
    name: string,
    rows: readonly StoredRow[],
    metric: string,
    isReplaced: (row: StoredRow) => boolean,
): CardModel => {
    const plotted = rows.filter(row => !isReplaced(row));
    const latestRun = rows.at(-1)?.run;
    const latest = [
        ...rows.filter(row => row.run === latestRun && isTraced(row)),
        ...rows.filter(row => row.run === latestRun && !isTraced(row)),
    ];
    const last = latest.at(-1);
    const when = ((last?.ts ?? '').slice(0, 19) || '?').replace('T', ' ');
    const runCount = new Set(plotted.map(row => row.run)).size;

    return {
        name,
        points: plotted.map(row => ({
            value: row.metrics?.[metric] ?? null,
            commitId: row.commitId ?? '',
            run: row.run ?? '',
            profiled: isTraced(row),
        })),
        meta: `${runCount} run(s) · last ${when}Z · ${last?.samples ?? '?'} sample(s) · shard ${last?.shard ?? '?'}`,
        latest: latestValues(latest),
    };
};

/** One card per scenario and variant, in the order the index first lists them. */
export const toCards = (rows: readonly StoredRow[], metric: string): CardModel[] => {
    const groups = new Map<string, StoredRow[]>();

    for (const row of rows) {
        const key = scenarioKey(row);

        groups.set(key, [...(groups.get(key) ?? []), row]);
    }
    const isReplaced = replacedRows(rows, metric);

    return [...groups].map(([name, group]) => toCard(name, group, metric, isReplaced));
};
