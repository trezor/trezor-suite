/**
 * Key scheme and object shapes of the e2e performance store, shared by every platform. Pure: each
 * platform's publish step does the I/O. Layout and rationale: docs/tests/perf-history.md.
 */

export const STORE_PREFIX = 'e2e/perf/v1';

/** The public origin the bucket is served on, for links printed next to a report. */
export const STORE_ORIGIN = 'https://dev.suite.sldev.cz';

/** Years of history at a handful of measurements per run; bounds the read-modify-write. */
const INDEX_LINE_LIMIT = 20000;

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

/** Mean, p75 and p90 of one metric over a measurement's samples. */
export type PerfMetricSpread = { mean: number; p75: number; p90: number };

/**
 * Beside `metrics`, never inside it: every reader takes each `metrics` key for a metric and its value
 * for the median, so a `p90` key there would chart as a metric of its own.
 */
export type PerfStoredSpread = Partial<Record<PerfStoredMetricKey, PerfMetricSpread>>;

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
    /** Only for a metric measured in two samples or more. */
    spread?: PerfStoredSpread;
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
    /** The median of each metric over `samples`. */
    metrics: PerfStoredMetrics;
    /** See `PerfMeasurement.spread`. Absent on single-sample rows and on rows written before it. */
    spread?: PerfStoredSpread;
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
            ...(measurement.spread && Object.keys(measurement.spread).length > 0
                ? { spread: measurement.spread }
                : {}),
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

/**
 * Seals only untraced measurements, which is how pull requests measure: Lighthouse tracing inflates
 * in-page numbers. Null when nothing untraced was measured, so the previous baseline stays.
 */
export const toBaselineDocument = (runs: readonly PerfRun[]): PerfBaselineDocument | null => {
    const untracedRuns = runs
        .map(run => ({
            context: run.context,
            measurements: run.measurements.filter(m => !isTraced(run.context, m)),
        }))
        .filter(run => run.measurements.length > 0);
    const [first] = untracedRuns;

    if (!first) {
        return null;
    }

    // A scenario measured by several shards is extra samples of the same thing, so it is averaged.
    const byLabel = new Map<string, PerfMeasurement>();

    for (const measurement of untracedRuns.flatMap(run => run.measurements)) {
        const label = measurementLabel(measurement);
        const existing = byLabel.get(label);

        byLabel.set(label, existing ? mergeMeasurements(existing, measurement) : measurement);
    }

    return {
        updatedAt: first.context.generatedAt,
        platform: first.context.platform,
        branch: first.context.branch,
        commitId: first.context.commitId,
        run: first.context.runId,
        ...(first.context.runUrl ? { runUrl: first.context.runUrl } : {}),
        measurements: Object.fromEntries(
            [...byLabel].map(([label, measurement]) => [label, measurement.metrics]),
        ),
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

    for (const [key, rows] of rowsByIndex) {
        files.push({ path: key, body: appendIndexRows(options.existingIndex?.[key] ?? '', rows) });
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

        for (const platformRuns of byPlatform.values()) {
            const document = toBaselineDocument(platformRuns);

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
