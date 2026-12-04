/**
 * Key scheme and object shapes of the e2e performance store, shared by every platform. Pure: each
 * platform's publish step does the I/O. Layout and rationale: docs/tests/perf-history.md.
 */

import { median } from './aggregate';

export const STORE_PREFIX = 'e2e/perf/v1';

/** The public origin the bucket is served on, for links printed next to a report. */
export const STORE_ORIGIN = 'https://dev.suite.sldev.cz';

/** Years of history at a handful of measurements per run; bounds the read-modify-write. */
const INDEX_LINE_LIMIT = 20000;

/** How many of a scenario's newest untraced commits its sealed value is the median of. */
export const BASELINE_COMMITS = 7;

/** Counted back from the sealing run: an older row no longer speaks for the branch. */
export const BASELINE_MAX_AGE_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

export type PerfPlatform = 'web' | 'desktop' | 'android' | 'ios';

/**
 * What the stored artifact is, so a reader knows how to open it: `lhr` and `flow-result` render as
 * Lighthouse HTML, the two `*-report` kinds are our own comparison documents.
 */
export type PerfArtifactKind = 'lhr' | 'flow-result' | 'native-report' | 'browser-report';

/** Namespaced by the instrument: `browser:` in-page, `rn:` React Native, `lh:` Lighthouse. */
export type PerfStoredMetricKey = `${'browser' | 'rn' | 'lh'}:${string}`;

/** Null means not measured. */
export type PerfStoredMetrics = Record<PerfStoredMetricKey, number | null>;

export type PerfArtifact = {
    kind: PerfArtifactKind;
    /** Key segment under the shard, unique within a run: `wallet-discovery`, `report`, … */
    name: string;
    body: string;
};

export type PerfMeasurement = {
    /** Lighthouse flow name on web, screen name on mobile. */
    scenario: string;
    /** Tells two measurements of one scenario in one run apart: a device model, a locale. */
    variant?: string;
    samples: number;
    metrics: PerfStoredMetrics;
    /** Name of the artifact this was reduced from. Several measurements may share one. */
    artifact?: string;
    /** See `PerfRunContext.profiled`; set per measurement when only some of a run was traced. */
    profiled?: boolean;
};

export type PerfRunContext = {
    platform: PerfPlatform;
    /** Branch under test — `github.head_ref` on a PR, `github.ref_name` otherwise. */
    branch: string;
    commitId: string;
    runId: string;
    runAttempt: string;
    /** The e2e job is sharded; a run holds one set of artifacts per shard. */
    shard: string;
    /** Set on pull requests, which file their index lines per PR instead of per branch. */
    prNumber?: string;
    runUrl?: string;
    generatedAt: string;
    /** Recorded under Lighthouse tracing, which inflates in-page numbers; never mix with bare runs. */
    profiled?: boolean;
    env?: Record<string, string | undefined>;
};

export type PerfRun = {
    context: PerfRunContext;
    artifacts: readonly PerfArtifact[];
    measurements: readonly PerfMeasurement[];
};

export type PerfIndexRow = {
    ts: string;
    platform: PerfPlatform;
    branch: string;
    commitId: string;
    run: string;
    attempt: string;
    shard: string;
    scenario: string;
    variant?: string;
    samples: number;
    metrics: PerfStoredMetrics;
    /** See `PerfRunContext.profiled`. */
    profiled?: boolean;
    env?: Record<string, string | undefined>;
    /** Key of the artifact this row was reduced from, relative to the prefix. */
    blob?: { kind: PerfArtifactKind; key: string };
};

export type PerfBaselineDocument = {
    updatedAt: string;
    platform: PerfPlatform;
    branch: string;
    commitId: string;
    run: string;
    runUrl?: string;
    /** Keyed `scenario` or `scenario [variant]`, holding the same metric map as an index row. */
    measurements: Record<string, PerfStoredMetrics>;
    /** Per measurement, what its median was taken over: absent on documents sealed before. */
    sources?: Record<string, PerfBaselineSource>;
};

export type PerfBaselineSource = {
    /** The newest commit the median covers, and when it was measured. */
    commitId: string;
    measuredAt: string;
    commits: number;
    samples: number;
};

export type PerfUploadFile = {
    /** Path relative to the bundle root, which is also the key relative to `STORE_PREFIX`. */
    path: string;
    body: string;
};

/** Not `/^-+|-+$/`: that is quadratic on long dash runs, and the input is a branch name (ReDoS). */
const trimDashes = (value: string): string => {
    let start = 0;
    let end = value.length;

    while (start < end && value[start] === '-') {
        start += 1;
    }
    while (end > start && value[end - 1] === '-') {
        end -= 1;
    }

    return value.slice(start, end);
};

/**
 * Branch and scenario names carry slashes and anything else a human types; keys stay flat,
 * printable and stable. Collisions do not matter — commit, run id and shard keep runs distinct.
 */
export const slugify = (value: string): string =>
    trimDashes(value.replace(/[^\w.\-/]+/g, '-').replace(/\//g, '__')).slice(0, 80) || 'unknown';

/** How a measurement is named in the baseline document and in a report. */
export const measurementLabel = ({ scenario, variant }: PerfMeasurement): string =>
    variant ? `${scenario} [${variant}]` : scenario;

export const runPrefix = ({
    platform,
    branch,
    commitId,
    runId,
    runAttempt,
    shard,
}: PerfRunContext): string =>
    `runs/${platform}/${slugify(branch)}/${commitId}/${runId}-${runAttempt}/shard-${slugify(shard)}`;

export const artifactKey = (context: PerfRunContext, artifactName: string): string =>
    `${runPrefix(context)}/${slugify(artifactName)}.json`;

/**
 * Pull requests run concurrently, so each run gets its own immutable file. A branch appends to one
 * rolling file; its publish job is serialized by a concurrency group.
 */
export const indexKey = (context: PerfRunContext): string =>
    context.prNumber
        ? `index/${context.platform}/pr/${context.prNumber}/${context.runId}-${context.runAttempt}-${slugify(context.shard)}.ndjson`
        : `index/${context.platform}/${slugify(context.branch)}/index.ndjson`;

export const isRollingIndex = (context: PerfRunContext): boolean => !context.prNumber;

export const baselineKey = (platform: PerfPlatform, branch: string): string =>
    `baseline/${platform}/${slugify(branch)}/latest.json`;

export const publicUrl = (key: string): string => `${STORE_ORIGIN}/${STORE_PREFIX}/${key}`;

export const toIndexRows = ({ context, artifacts, measurements }: PerfRun): PerfIndexRow[] => {
    const kindByName = new Map(artifacts.map(artifact => [artifact.name, artifact.kind]));

    return measurements.map(measurement => {
        // No blob rather than a dangling key when the run did not produce the named artifact.
        const kind = measurement.artifact ? kindByName.get(measurement.artifact) : undefined;

        return {
            ts: context.generatedAt,
            platform: context.platform,
            branch: context.branch,
            commitId: context.commitId,
            run: context.runId,
            attempt: context.runAttempt,
            shard: context.shard,
            scenario: measurement.scenario,
            ...(measurement.variant ? { variant: measurement.variant } : {}),
            samples: measurement.samples,
            metrics: measurement.metrics,
            ...(context.profiled || measurement.profiled ? { profiled: true } : {}),
            ...(context.env ? { env: context.env } : {}),
            ...(measurement.artifact && kind
                ? { blob: { kind, key: artifactKey(context, measurement.artifact) } }
                : {}),
        };
    });
};

export const renderNdjson = (rows: readonly PerfIndexRow[]): string =>
    rows.map(row => JSON.stringify(row)).join('\n') + (rows.length > 0 ? '\n' : '');

/** A line the file already holds that cannot be parsed is dropped, never allowed to fail a run. */
export const parseNdjson = (text: string): PerfIndexRow[] =>
    text
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .flatMap(line => {
            try {
                return [JSON.parse(line) as PerfIndexRow];
            } catch {
                return [];
            }
        });

// No attempt: a re-run's publish job republishes the shards attempt 1 already measured.
const rowIdentity = (row: PerfIndexRow) =>
    `${row.platform}/${row.run}/${row.shard}/${row.scenario}/${row.variant ?? ''}`;

/** A re-run replaces its run's lines, so it corrects a point on the trend instead of doubling it. */
export const appendIndexRows = (existing: string, rows: readonly PerfIndexRow[]): string => {
    const incoming = new Set(rows.map(rowIdentity));
    const kept = parseNdjson(existing).filter(row => !incoming.has(rowIdentity(row)));

    return renderNdjson([...kept, ...rows].slice(-INDEX_LINE_LIMIT));
};

/** Weighted by sample count; a metric only one side measured keeps that side's value. */
const mergeMeasurements = (a: PerfMeasurement, b: PerfMeasurement): PerfMeasurement => {
    const metrics: Record<string, number | null> = { ...a.metrics };

    for (const [key, value] of Object.entries(b.metrics)) {
        const existing = metrics[key];

        metrics[key] =
            existing == null || value == null
                ? (existing ?? value)
                : (existing * a.samples + value * b.samples) / (a.samples + b.samples);
    }

    return { ...a, samples: a.samples + b.samples, metrics };
};

const measuredAt = (row: PerfIndexRow) => Date.parse(row.ts);

/** A commit measured by several shards is one point: its rows are averaged by sample count. */
const mergeCommitRows = (a: PerfIndexRow, b: PerfIndexRow): PerfIndexRow => ({
    ...a,
    ...mergeMeasurements(a, b),
    ts: measuredAt(b) > measuredAt(a) ? b.ts : a.ts,
});

export type PerfBaselineSeal = {
    /** Null when no untraced row is recent enough, so the previous baseline stays. */
    document: PerfBaselineDocument | null;
    /** Measured untraced before, but not within the window: they leave the baseline. */
    dropped: string[];
};

/**
 * Seals each measurement from the branch's rolling index rather than from this run alone, so a night
 * that missed a scenario does not drop it and one noisy night does not become the reference: the
 * median of its newest untraced commits within the window. Only untraced rows count, which is how
 * pull requests measure: Lighthouse tracing inflates in-page numbers. Old values are not carried
 * over as they are, or a removed scenario would never leave.
 */
export const toBaselineDocument = (
    rows: readonly PerfIndexRow[],
    sealer: PerfRunContext,
): PerfBaselineSeal => {
    const oldest = Date.parse(sealer.generatedAt) - BASELINE_MAX_AGE_DAYS * DAY_MS;
    const untraced = rows.filter(row => !row.profiled);
    const byLabel = new Map<string, Map<string, PerfIndexRow>>();

    for (const row of untraced.filter(candidate => measuredAt(candidate) >= oldest)) {
        const label = measurementLabel(row);
        const commits = byLabel.get(label) ?? new Map<string, PerfIndexRow>();
        const existing = commits.get(row.commitId);

        commits.set(row.commitId, existing ? mergeCommitRows(existing, row) : row);
        byLabel.set(label, commits);
    }

    // Named for one more window after it leaves, then no longer: the index keeps months of rows,
    // and a renamed scenario would otherwise be reported every night.
    const lastWarned = oldest - BASELINE_MAX_AGE_DAYS * DAY_MS;
    const dropped = [
        ...new Set(
            untraced.filter(candidate => measuredAt(candidate) >= lastWarned).map(measurementLabel),
        ),
    ]
        .filter(label => !byLabel.has(label))
        .toSorted();

    if (byLabel.size === 0) {
        return { document: null, dropped };
    }

    const measurements: Record<string, PerfStoredMetrics> = {};
    const sources: Record<string, PerfBaselineSource> = {};

    for (const [label, commits] of byLabel) {
        const newest = [...commits.values()]
            .toSorted((a, b) => measuredAt(b) - measuredAt(a))
            .slice(0, BASELINE_COMMITS);
        const keys = [...new Set(newest.flatMap(row => Object.keys(row.metrics)))];
        const [latest] = newest;

        measurements[label] = Object.fromEntries(
            keys.map(key => {
                const values = newest
                    .map(row => row.metrics[key as PerfStoredMetricKey])
                    .filter((value): value is number => typeof value === 'number');

                return [key, values.length > 0 ? median(values) : null];
            }),
        );
        if (latest) {
            sources[label] = {
                commitId: latest.commitId,
                measuredAt: latest.ts,
                commits: newest.length,
                samples: newest.reduce((total, row) => total + row.samples, 0),
            };
        }
    }

    return {
        document: {
            updatedAt: sealer.generatedAt,
            platform: sealer.platform,
            branch: sealer.branch,
            commitId: sealer.commitId,
            run: sealer.runId,
            ...(sealer.runUrl ? { runUrl: sealer.runUrl } : {}),
            measurements,
            sources,
        },
        dropped,
    };
};

/**
 * The files to upload for one CI run — artifacts, index lines and optionally the baseline — with
 * paths relative to `STORE_PREFIX`. Artifacts come first so that, uploaded in order, an index line
 * never points at a missing object.
 */
export const buildUploadBundle = (
    runs: readonly PerfRun[],
    options: {
        /** Current contents of each rolling index, per key: every platform has its own index. */
        existingIndex?: Readonly<Record<string, string>>;
        sealBaseline?: boolean;
        log?: (message: string) => void;
    } = {},
): PerfUploadFile[] => {
    const files: PerfUploadFile[] = runs.flatMap(run =>
        run.artifacts.map(artifact => ({
            path: artifactKey(run.context, artifact.name),
            body: artifact.body,
        })),
    );

    const rowsByIndex = new Map<string, { context: PerfRunContext; rows: PerfIndexRow[] }>();

    for (const run of runs) {
        const key = indexKey(run.context);
        const entry = rowsByIndex.get(key) ?? { context: run.context, rows: [] };

        entry.rows.push(...toIndexRows(run));
        rowsByIndex.set(key, entry);
    }

    const indexBodies = new Map<string, string>();

    for (const [key, { context, rows }] of rowsByIndex) {
        const body = isRollingIndex(context)
            ? appendIndexRows(options.existingIndex?.[key] ?? '', rows)
            : renderNdjson(rows);

        indexBodies.set(key, body);
        files.push({ path: key, body });
    }

    if (options.sealBaseline) {
        // One baseline per platform: labels like `wallet-discovery [T3W1]` exist on web and desktop.
        const byPlatform = new Map<PerfPlatform, PerfRun[]>();

        for (const run of runs) {
            byPlatform.set(run.context.platform, [
                ...(byPlatform.get(run.context.platform) ?? []),
                run,
            ]);
        }

        for (const [platform, platformRuns] of byPlatform) {
            // Dated by a run that measured something untraced, not by a traced shard.
            const sealer =
                platformRuns.find(
                    run =>
                        !run.context.profiled &&
                        run.measurements.some(measurement => !measurement.profiled),
                ) ?? platformRuns[0];

            if (!sealer) continue;

            // A rolling index holds the branch's earlier runs as well as this one; a pull request
            // files each shard separately, so every index this platform wrote is read.
            const { document, dropped } = toBaselineDocument(
                [...new Set(platformRuns.map(run => indexKey(run.context)))].flatMap(key =>
                    parseNdjson(indexBodies.get(key) ?? ''),
                ),
                sealer.context,
            );

            for (const label of dropped) {
                options.log?.(
                    `::warning::[performance] ${label} has no untraced ${platform} run on ${sealer.context.branch} in the last ${BASELINE_MAX_AGE_DAYS} days, so it leaves the baseline.`,
                );
            }

            if (document) {
                files.push({
                    path: baselineKey(document.platform, document.branch),
                    body: `${JSON.stringify(document, null, 2)}\n`,
                });
            }
        }
    }

    return files;
};
