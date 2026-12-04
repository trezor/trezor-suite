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

/**
 * A sealed value is the median of a scenario's untraced runs within this many days of the sealing
 * run, or of its newest `BASELINE_RUNS` runs when the window holds fewer.
 */
export const BASELINE_WINDOW_DAYS = 7;

/**
 * The fewest runs a sealed value covers, however old. A scenario none of the platform's newest this
 * many untraced runs measured has left: it was removed or renamed.
 */
export const BASELINE_RUNS = 7;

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
    /** Set on pull requests, which keep their index per PR instead of per branch. */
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
    /** The CI run, so a point on a chart links to the job that measured it. Absent on older rows. */
    runUrl?: string;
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
    runs: number;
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
 * One rolling file per branch, and one per pull request so a reader can find every run of it without
 * listing the bucket, which a static page cannot do. Both are appended to read-modify-write; the
 * publish job's concurrency group is keyed by the ref, so two runs never write the same file at once.
 */
export const indexKey = (context: PerfRunContext): string =>
    context.prNumber
        ? `index/${context.platform}/pr/${slugify(context.prNumber)}/index.ndjson`
        : `index/${context.platform}/${slugify(context.branch)}/index.ndjson`;

export const baselineKey = (platform: PerfPlatform, branch: string): string =>
    `baseline/${platform}/${slugify(branch)}/latest.json`;

export const publicUrl = (key: string): string => `${STORE_ORIGIN}/${STORE_PREFIX}/${key}`;

/** Lighthouse tracing inflates in-page numbers, so a traced measurement is never compared bare. */
const isTraced = (context: PerfRunContext, measurement: PerfMeasurement): boolean =>
    Boolean(context.profiled || measurement.profiled);

export type DashboardUrlParams = {
    platform: PerfPlatform;
    /** Opens every run of the pull request instead of a branch trend. */
    prNumber?: string;
    branch?: string;
};

/** The page `packages/perf-e2e/dashboard/index.html` is deployed as, with its view preselected. */
export const dashboardUrl = ({ platform, prNumber, branch }: DashboardUrlParams): string => {
    const query = new URLSearchParams({ platform });

    if (prNumber) query.set('pr', prNumber);
    if (branch) query.set('branch', branch);

    return `${publicUrl('dashboard/index.html')}?${query.toString()}`;
};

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
            ...(isTraced(context, measurement) ? { profiled: true } : {}),
            ...(context.runUrl ? { runUrl: context.runUrl } : {}),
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

const shardOf = (row: PerfIndexRow) => `${row.platform}/${row.run}/${row.shard}`;

/**
 * A run's shard replaces every line it had before, from any attempt: a re-run corrects its points
 * instead of doubling them, and a scenario the re-run no longer measured does not linger beside
 * them. The new lines take the old ones' place, or follow the run's other shards, because readers
 * take file order as time order.
 */
export const appendIndexRows = (existing: string, rows: readonly PerfIndexRow[]): string => {
    const incoming = new Set(rows.map(shardOf));
    const runs = new Set(rows.map(row => row.run));
    const previous = parseNdjson(existing);
    const kept = previous.filter(row => !incoming.has(shardOf(row)));
    const firstReplaced = previous.findIndex(row => incoming.has(shardOf(row)));
    const lastOfRun = kept.findLastIndex(row => runs.has(row.run));
    // Nothing before the first replaced line was dropped, so its index is the same in `kept`.
    let at = kept.length;
    if (firstReplaced !== -1) {
        at = firstReplaced;
    } else if (lastOfRun !== -1) {
        at = lastOfRun + 1;
    }

    return renderNdjson(
        [...kept.slice(0, at), ...rows, ...kept.slice(at)].slice(-INDEX_LINE_LIMIT),
    );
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

/** A run measured by several shards is one point: its rows are averaged by sample count. */
const mergeRunRows = (a: PerfIndexRow, b: PerfIndexRow): PerfIndexRow => ({
    ...a,
    ...mergeMeasurements(a, b),
    ts: measuredAt(b) > measuredAt(a) ? b.ts : a.ts,
});

export type PerfBaselineSeal = {
    /** Null when the index holds no untraced row, so the previous baseline stays. */
    document: PerfBaselineDocument | null;
    /** Left the baseline lately: none of the newest `BASELINE_RUNS` untraced runs measured them. */
    dropped: string[];
};

/**
 * Seals each measurement from the branch's rolling index rather than from this run alone, so a night
 * that missed a scenario does not drop it and one noisy night does not become the reference: the
 * median of its untraced runs within the window. Each run is one point, so nightlies of one commit
 * over a quiet week are several points, not one averaged night. Only untraced rows count, which is
 * how pull requests measure: Lighthouse tracing inflates in-page numbers. No row is too old: while
 * no newer untraced run exists, the last ones still say what the branch costs.
 */
export const toBaselineDocument = (
    rows: readonly PerfIndexRow[],
    sealer: PerfRunContext,
): PerfBaselineSeal => {
    const pointsByLabel = new Map<string, Map<string, PerfIndexRow>>();
    const runTimes = new Map<string, number>();

    for (const row of rows.filter(candidate => !candidate.profiled)) {
        const label = measurementLabel(row);
        const points = pointsByLabel.get(label) ?? new Map<string, PerfIndexRow>();
        const existing = points.get(row.run);

        points.set(row.run, existing ? mergeRunRows(existing, row) : row);
        pointsByLabel.set(label, points);
        runTimes.set(row.run, Math.max(runTimes.get(row.run) ?? 0, measuredAt(row)));
    }

    const runs = [...runTimes.keys()].toSorted(
        (a, b) => (runTimes.get(b) ?? 0) - (runTimes.get(a) ?? 0),
    );
    const windowStart = Date.parse(sealer.generatedAt) - BASELINE_WINDOW_DAYS * DAY_MS;
    const recent = runs.filter(run => (runTimes.get(run) ?? 0) >= windowStart).length;
    const inWindow = new Set(runs.slice(0, Math.max(recent, BASELINE_RUNS)));
    const current = new Set(runs.slice(0, BASELINE_RUNS));
    // Named until another `BASELINE_RUNS` runs went by, then no longer: the index keeps months of
    // rows, and a renamed scenario would otherwise be reported every night.
    const lately = new Set(runs.slice(0, 2 * BASELINE_RUNS));
    const measuredIn = (label: string, wanted: Set<string>) =>
        [...(pointsByLabel.get(label)?.keys() ?? [])].some(run => wanted.has(run));

    const labels = [...pointsByLabel.keys()];
    const kept = labels.filter(label => measuredIn(label, current));
    const dropped = labels
        .filter(label => !measuredIn(label, current) && measuredIn(label, lately))
        .toSorted();

    if (kept.length === 0) {
        return { document: null, dropped };
    }

    const measurements: Record<string, PerfStoredMetrics> = {};
    const sources: Record<string, PerfBaselineSource> = {};

    for (const label of kept) {
        const points = [...(pointsByLabel.get(label)?.values() ?? [])]
            .filter(point => inWindow.has(point.run))
            .toSorted((a, b) => measuredAt(b) - measuredAt(a));
        const keys = [...new Set(points.flatMap(point => Object.keys(point.metrics)))];
        const [latest] = points;

        measurements[label] = Object.fromEntries(
            keys.map(key => {
                const values = points
                    .map(point => point.metrics[key as PerfStoredMetricKey])
                    .filter((value): value is number => typeof value === 'number');

                return [key, values.length > 0 ? median(values) : null];
            }),
        );
        if (latest) {
            sources[label] = {
                commitId: latest.commitId,
                measuredAt: latest.ts,
                runs: points.length,
                samples: points.reduce((total, point) => total + point.samples, 0),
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
        /** Current contents of each index, per key: every platform and pull request has its own. */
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

    const rowsByIndex = new Map<string, PerfIndexRow[]>();

    for (const run of runs) {
        const key = indexKey(run.context);

        rowsByIndex.set(key, [...(rowsByIndex.get(key) ?? []), ...toIndexRows(run)]);
    }

    const indexBodies = new Map<string, string>();

    for (const [key, rows] of rowsByIndex) {
        const body = appendIndexRows(options.existingIndex?.[key] ?? '', rows);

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
            // Dated by a run that measured something untraced, or by any run when none did:
            // the measurements come from the index either way.
            const sealer =
                platformRuns.find(
                    run =>
                        !run.context.profiled &&
                        run.measurements.some(measurement => !measurement.profiled),
                ) ?? platformRuns[0];

            if (!sealer) continue;

            // The rolling index holds the branch's earlier runs as well as this one.
            const { document, dropped } = toBaselineDocument(
                [...new Set(platformRuns.map(run => indexKey(run.context)))].flatMap(key =>
                    parseNdjson(indexBodies.get(key) ?? ''),
                ),
                sealer.context,
            );

            for (const label of dropped) {
                options.log?.(
                    `::warning::[performance] ${label} was not measured in the newest ${BASELINE_RUNS} untraced ${platform} runs on ${sealer.context.branch}, so it leaves the baseline.`,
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
