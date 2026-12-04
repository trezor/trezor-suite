import type { PerfIndexRow, PerfRun, PerfRunContext } from './store';
import {
    BASELINE_RUNS,
    BASELINE_WINDOW_DAYS,
    appendIndexRows,
    artifactKey,
    baselineKey,
    buildUploadBundle,
    dashboardUrl,
    indexKey,
    measurementLabel,
    parseNdjson,
    publicUrl,
    renderNdjson,
    slugify,
    toBaselineDocument,
    toIndexRows,
} from './store';

const context: PerfRunContext = {
    platform: 'android',
    branch: 'feat/native-e2e-perf-metrics',
    commitId: 'ec599e58884046a48e76624c63a644663278b384',
    runId: '1842',
    runAttempt: '1',
    shard: '1',
    generatedAt: '2026-09-18T07:30:00.000Z',
};

const run: PerfRun = {
    context,
    artifacts: [{ kind: 'native-report', name: 'report', body: '{"screens":[]}\n' }],
    measurements: [
        {
            scenario: 'home',
            samples: 3,
            metrics: { 'rn:ttffMs': 412, 'rn:ttiMs': 980 },
            artifact: 'report',
        },
        { scenario: 'accounts', samples: 3, metrics: { 'rn:ttffMs': null }, artifact: 'report' },
    ],
};

const webRun: PerfRun = {
    context: { ...context, platform: 'web', shard: '3' },
    artifacts: [{ kind: 'flow-result', name: 'wallet-discovery', body: '{}' }],
    measurements: [
        {
            scenario: 'wallet-discovery',
            variant: 'T3W1',
            samples: 5,
            metrics: { 'lh:total-blocking-time': 672.46 },
            artifact: 'wallet-discovery',
        },
    ],
};

describe('slugify', () => {
    it('flattens slashes and drops what a key cannot carry', () => {
        expect(slugify('feat/native-e2e-perf-metrics')).toBe('feat__native-e2e-perf-metrics');
        expect(slugify('release/2026-09 (rc1)')).toBe('release__2026-09-rc1');
        expect(slugify('')).toBe('unknown');
    });

    it('trims dashes off both ends', () => {
        expect(slugify('---feat--thing---')).toBe('feat--thing');
    });

    it('stays linear on a long run of dashes, which a backtracking trim would not', () => {
        const started = Date.now();

        expect(slugify(`${'-'.repeat(200_000)}x`)).toBe('x');
        expect(Date.now() - started).toBeLessThan(1000);
    });
});

describe('keys', () => {
    it('puts the platform high, so lifecycle rules can differ per platform', () => {
        expect(artifactKey(context, 'report')).toBe(
            'runs/android/feat__native-e2e-perf-metrics/ec599e58884046a48e76624c63a644663278b384/1842-1/shard-1/report.json',
        );
        expect(artifactKey({ ...context, platform: 'web' }, 'report')).toContain('runs/web/');
    });

    it('keeps the shards of one run apart', () => {
        expect(artifactKey({ ...context, shard: '2' }, 'report')).not.toBe(
            artifactKey(context, 'report'),
        );
    });

    it('keeps one index per pull request, so a reader finds every run without listing the bucket', () => {
        expect(indexKey({ ...context, prNumber: '32587' })).toBe(
            'index/android/pr/32587/index.ndjson',
        );
        expect(indexKey({ ...context, prNumber: '32587', shard: '2', runId: '1843' })).toBe(
            indexKey({ ...context, prNumber: '32587' }),
        );
    });

    it('appends branch runs to one rolling index per platform', () => {
        expect(indexKey({ ...context, branch: 'develop' })).toBe(
            'index/android/develop/index.ndjson',
        );
    });

    it('serves every key from the public origin', () => {
        expect(publicUrl(baselineKey('web', 'develop'))).toBe(
            'https://dev.suite.sldev.cz/e2e/perf/v1/baseline/web/develop/latest.json',
        );
    });
});

describe('dashboardUrl', () => {
    it.each([
        [{ platform: 'desktop', prNumber: '35380' }, '?platform=desktop&pr=35380'],
        [
            { platform: 'android', branch: 'release/26.11' },
            '?platform=android&branch=release%2F26.11',
        ],
    ] as const)('preselects the view of %j', (params, query) => {
        expect(dashboardUrl(params)).toBe(publicUrl(`dashboard/index.html${query}`));
    });
});

describe('measurementLabel', () => {
    it('keeps two variants of one scenario apart', () => {
        expect(measurementLabel({ scenario: 'home', samples: 1, metrics: {} })).toBe('home');
        expect(
            measurementLabel({ scenario: 'home', variant: 'T3W1', samples: 1, metrics: {} }),
        ).toBe('home [T3W1]');
    });
});

describe('toIndexRows', () => {
    it('carries the identity, the metrics and the artifact to drill into', () => {
        expect(toIndexRows(run)[0]).toMatchObject({
            platform: 'android',
            scenario: 'home',
            shard: '1',
            samples: 3,
            metrics: { 'rn:ttffMs': 412, 'rn:ttiMs': 980 },
            blob: { kind: 'native-report', key: artifactKey(context, 'report') },
        });
    });

    it('labels a Lighthouse artifact by its own kind', () => {
        expect(toIndexRows(webRun)[0]?.blob?.kind).toBe('flow-result');
    });

    it('keeps an unmeasured metric as null rather than dropping it', () => {
        expect(toIndexRows(run)[1]?.metrics).toEqual({ 'rn:ttffMs': null });
    });

    it('marks a row from a profiled run, so a trend can keep the two populations apart', () => {
        const rows = toIndexRows({ ...run, context: { ...context, profiled: true } });

        expect(rows[0]?.profiled).toBe(true);
    });

    it('leaves the mark off an ordinary run rather than writing false on every row', () => {
        expect(toIndexRows(run)[0]).not.toHaveProperty('profiled');
    });

    it('links a row to the CI run that measured it', () => {
        const runUrl = 'https://github.com/trezor/trezor-suite/actions/runs/1842';

        expect(toIndexRows({ ...run, context: { ...context, runUrl } })[0]?.runUrl).toBe(runUrl);
        expect(toIndexRows(run)[0]).not.toHaveProperty('runUrl');
    });

    it('leaves out the blob when the named artifact was not produced', () => {
        const rows = toIndexRows({
            ...run,
            artifacts: [],
        });

        expect(rows[0]?.blob).toBeUndefined();
        expect(rows[0]?.metrics).toEqual({ 'rn:ttffMs': 412, 'rn:ttiMs': 980 });
    });
});

describe('ndjson', () => {
    it('round-trips rows', () => {
        expect(parseNdjson(renderNdjson(toIndexRows(run)))).toEqual(toIndexRows(run));
    });

    it('renders nothing for no rows', () => {
        expect(renderNdjson([])).toBe('');
    });

    it('drops a line it cannot parse instead of failing', () => {
        expect(parseNdjson('{"scenario":"home"}\nnot json\n\n')).toEqual([{ scenario: 'home' }]);
    });
});

describe('appendIndexRows', () => {
    const existing = renderNdjson(toIndexRows(run));

    it('adds the rows of a later run after the ones already there', () => {
        const later = toIndexRows({ ...run, context: { ...context, runId: '1843' } });

        expect(parseNdjson(appendIndexRows(existing, later))).toHaveLength(4);
    });

    it('replaces the lines of a re-run instead of doubling them', () => {
        expect(parseNdjson(appendIndexRows(existing, toIndexRows(run)))).toHaveLength(2);
    });

    it('replaces the lines a later attempt of the same run republishes', () => {
        const secondAttempt = toIndexRows({ ...run, context: { ...context, runAttempt: '2' } });
        const rows = parseNdjson(appendIndexRows(existing, secondAttempt));

        expect(rows).toHaveLength(2);
        expect(rows.map(row => row.attempt)).toEqual(['2', '2']);
    });

    it('puts a re-run back where the run stood, before the runs that came after it', () => {
        const later = toIndexRows({ ...run, context: { ...context, runId: '1843' } });
        const index = appendIndexRows(existing, later);
        const rerun = toIndexRows({ ...run, context: { ...context, runAttempt: '2' } });

        expect(parseNdjson(appendIndexRows(index, rerun)).map(row => row.run)).toEqual([
            '1842',
            '1842',
            '1843',
            '1843',
        ]);
    });

    it('drops a scenario the re-run of a shard no longer measured', () => {
        const secondAttempt = toIndexRows({
            ...run,
            context: { ...context, runAttempt: '2' },
            measurements: run.measurements.slice(0, 1),
        });
        const rows = parseNdjson(appendIndexRows(existing, secondAttempt));

        expect(rows.map(row => [row.scenario, row.attempt])).toEqual([
            [run.measurements[0]!.scenario, '2'],
        ]);
    });

    it("puts a shard the run did not have yet after the run's other shards", () => {
        const later = toIndexRows({ ...run, context: { ...context, runId: '1843' } });
        const index = appendIndexRows(existing, later);
        const otherShard = toIndexRows({ ...run, context: { ...context, shard: '2' } });

        expect(
            parseNdjson(appendIndexRows(index, otherShard)).map(row => `${row.run}/${row.shard}`),
        ).toEqual(['1842/1', '1842/1', '1842/2', '1842/2', '1843/1', '1843/1']);
    });

    it('keeps the lines of another shard of the same run', () => {
        const otherShard = toIndexRows({ ...run, context: { ...context, shard: '2' } });

        expect(parseNdjson(appendIndexRows(existing, otherShard))).toHaveLength(4);
    });

    it('keeps the lines of another platform measured at the same time', () => {
        const other = toIndexRows({ ...run, context: { ...context, platform: 'ios' } });

        expect(parseNdjson(appendIndexRows(existing, other))).toHaveLength(4);
    });

    it('starts a file that does not exist yet', () => {
        expect(parseNdjson(appendIndexRows('', toIndexRows(run)))).toHaveLength(2);
    });
});

describe('toBaselineDocument', () => {
    const sealer: PerfRunContext = {
        ...context,
        branch: 'develop',
        generatedAt: '2026-09-18T07:30:00.000Z',
    };
    const daysAgo = (days: number) =>
        new Date(Date.parse(sealer.generatedAt) - days * 24 * 60 * 60 * 1000).toISOString();
    const row = (overrides: Partial<PerfIndexRow> = {}): PerfIndexRow => ({
        ts: daysAgo(0),
        platform: 'android',
        branch: 'develop',
        commitId: 'c0',
        run: '1',
        attempt: '1',
        shard: '1',
        scenario: 'home',
        samples: 3,
        metrics: { 'rn:ttffMs': 400 },
        ...overrides,
    });

    // One untraced run per entry, newest first, a day apart unless `days` says otherwise.
    const runRows = (values: number[], days = (index: number) => index, scenario = 'home') =>
        values.map((value, index) =>
            row({
                ts: daysAgo(days(index)),
                run: `r${index}`,
                commitId: `c${index}`,
                scenario,
                metrics: { 'rn:ttffMs': value },
            }),
        );

    it('takes the median of at least the newest runs, so one noisy night is not the reference', () => {
        // Two days apart, so the window holds four; the newest seven count however old.
        const rows = runRows([100, 900, 300, 500, 700, 200, 600, 5000, 5000], index => 2 * index);

        const { document } = toBaselineDocument(rows, sealer);

        expect(document?.measurements.home).toEqual({ 'rn:ttffMs': 500 });
        expect(document?.sources?.home).toEqual({
            commitId: 'c0',
            measuredAt: daysAgo(0),
            runs: BASELINE_RUNS,
            samples: 3 * BASELINE_RUNS,
        });
    });

    it('takes every run of the window when it holds more than the minimum', () => {
        const values = [100, 100, 100, 100, 100, 900, 900, 900, 900];
        const rows = runRows(values, index => (index * BASELINE_WINDOW_DAYS) / values.length);

        const { document } = toBaselineDocument(rows, sealer);

        expect(document?.sources?.home).toMatchObject({ runs: values.length });
        expect(document?.measurements.home).toEqual({ 'rn:ttffMs': 100 });
    });

    it('counts each run of one commit as its own point', () => {
        const rows = runRows([100, 100, 900]).map(point => ({ ...point, commitId: 'quiet' }));

        const { document } = toBaselineDocument(rows, sealer);

        expect(document?.measurements.home).toEqual({ 'rn:ttffMs': 100 });
        expect(document?.sources?.home).toMatchObject({ runs: 3 });
    });

    it('counts a run once, averaging the shards that measured it by their samples', () => {
        const { document } = toBaselineDocument(
            [
                row({ shard: '1', samples: 3, metrics: { 'rn:ttffMs': 400 } }),
                row({ shard: '2', samples: 1, metrics: { 'rn:ttffMs': 800 } }),
            ],
            sealer,
        );

        expect(document?.measurements.home).toEqual({ 'rn:ttffMs': 500 });
        expect(document?.sources?.home).toMatchObject({ runs: 1, samples: 4 });
    });

    it('keeps a scenario this run missed, from its earlier rows', () => {
        const { document, dropped } = toBaselineDocument(
            [
                row({ run: 'r8', commitId: 'c8', ts: daysAgo(3), scenario: 'accounts' }),
                row({ run: 'r9', commitId: 'c9' }),
            ],
            sealer,
        );

        expect(Object.keys(document?.measurements ?? {}).toSorted()).toEqual(['accounts', 'home']);
        expect(document?.sources?.accounts?.commitId).toBe('c8');
        expect(dropped).toEqual([]);
    });

    it('never counts a traced row: tracing inflates in-page numbers', () => {
        const { document } = toBaselineDocument(
            [row(), row({ shard: '2', profiled: true, metrics: { 'rn:ttffMs': 9000 } })],
            sealer,
        );

        expect(document?.measurements.home).toEqual({ 'rn:ttffMs': 400 });
    });

    it('drops a scenario none of the newest runs measured, and names it', () => {
        const { document, dropped } = toBaselineDocument(
            [
                ...runRows(Array<number>(BASELINE_RUNS).fill(400)),
                row({ run: 'old', scenario: 'accounts', ts: daysAgo(BASELINE_RUNS) }),
                // Traced only: it never had an untraced value to lose.
                row({ scenario: 'flow', profiled: true }),
            ],
            sealer,
        );

        expect(Object.keys(document?.measurements ?? {})).toEqual(['home']);
        expect(dropped).toEqual(['accounts']);
    });

    it('stops naming a dropped scenario once as many runs again went by', () => {
        const { dropped } = toBaselineDocument(
            [
                ...runRows(Array<number>(2 * BASELINE_RUNS).fill(400)),
                row({ run: 'old', scenario: 'renamed', ts: daysAgo(2 * BASELINE_RUNS) }),
            ],
            sealer,
        );

        expect(dropped).toEqual([]);
    });

    it('keeps sealing from old runs while no newer untraced run exists', () => {
        const { document, dropped } = toBaselineDocument(
            runRows([400, 500, 600], index => 30 + index),
            sealer,
        );

        expect(document?.measurements.home).toEqual({ 'rn:ttffMs': 500 });
        expect(dropped).toEqual([]);
    });

    it('keys a variant separately', () => {
        const { document } = toBaselineDocument(
            [row({ variant: 'T3W1' }), row({ variant: 'T3T1' })],
            sealer,
        );

        expect(Object.keys(document?.measurements ?? {}).toSorted()).toEqual([
            'home [T3T1]',
            'home [T3W1]',
        ]);
    });

    it('dates the document by the run that sealed it', () => {
        expect(toBaselineDocument([row({ ts: daysAgo(2) })], sealer).document).toMatchObject({
            updatedAt: sealer.generatedAt,
            commitId: sealer.commitId,
            run: sealer.runId,
        });
    });

    it('seals nothing when the index holds no untraced row', () => {
        expect(toBaselineDocument([], sealer).document).toBeNull();
        expect(toBaselineDocument([row({ profiled: true })], sealer).document).toBeNull();
    });
});

describe('buildUploadBundle', () => {
    it('writes artifacts before the index, so no line points at a missing object', () => {
        const paths = buildUploadBundle([run]).map(file => file.path);

        expect(paths).toEqual([artifactKey(context, 'report'), indexKey(context)]);
    });

    it('writes one artifact per shard and one shared rolling index', () => {
        const second = { ...run, context: { ...context, shard: '2' } };
        const paths = buildUploadBundle([run, second]).map(file => file.path);

        expect(paths).toEqual([
            artifactKey(context, 'report'),
            artifactKey({ ...context, shard: '2' }, 'report'),
            indexKey(context),
        ]);
    });

    it('seals the baseline only when asked', () => {
        expect(buildUploadBundle([run]).map(file => file.path)).not.toContain(
            baselineKey('android', context.branch),
        );
        expect(buildUploadBundle([run], { sealBaseline: true }).map(file => file.path)).toContain(
            baselineKey('android', context.branch),
        );
    });

    it('keeps the previous baseline when a run measured nothing untraced', () => {
        const traced = { ...run, context: { ...context, profiled: true } };
        const paths = buildUploadBundle([traced], { sealBaseline: true }).map(file => file.path);

        expect(paths).not.toContain(baselineKey('android', context.branch));
        expect(paths).toContain(indexKey(context));
    });

    it('seals from the rows the index already holds, so a scenario this run missed stays', () => {
        const yesterday = toIndexRows({
            ...run,
            context: { ...context, runId: '1841', commitId: 'yesterday' },
            measurements: [{ scenario: 'receive', samples: 3, metrics: { 'rn:ttffMs': 300 } }],
        }).map(row => ({ ...row, ts: '2026-09-17T07:30:00.000Z' }));
        const baseline = buildUploadBundle([run], {
            existingIndex: { [indexKey(context)]: renderNdjson(yesterday) },
            sealBaseline: true,
        }).find(file => file.path === baselineKey('android', context.branch));

        expect(Object.keys(JSON.parse(baseline?.body ?? '{}').measurements).toSorted()).toEqual([
            'accounts',
            'home',
            'receive',
        ]);
    });

    it('dates the baseline by a run it was sealed from, not by a traced shard', () => {
        const traced: PerfRun = {
            ...run,
            context: {
                ...context,
                shard: '0',
                profiled: true,
                generatedAt: '2026-09-18T06:00:00Z',
            },
        };
        const baseline = buildUploadBundle([traced, run], { sealBaseline: true }).find(
            file => file.path === baselineKey('android', context.branch),
        );

        expect(JSON.parse(baseline?.body ?? '{}').updatedAt).toBe(context.generatedAt);
    });

    it('seals from every shard when each writes its own index file', () => {
        const prContext = { ...context, prNumber: '32587' };
        const secondShard: PerfRun = {
            ...run,
            context: { ...prContext, shard: '2' },
            measurements: [{ scenario: 'receive', samples: 3, metrics: { 'rn:ttffMs': 300 } }],
        };
        const baseline = buildUploadBundle([{ ...run, context: prContext }, secondShard], {
            sealBaseline: true,
        }).find(file => file.path === baselineKey('android', context.branch));

        expect(Object.keys(JSON.parse(baseline?.body ?? '{}').measurements).toSorted()).toEqual([
            'accounts',
            'home',
            'receive',
        ]);
    });

    it('warns about a scenario the newest runs no longer measure', () => {
        const removed = toIndexRows({
            ...run,
            context: { ...context, runId: '1700', commitId: 'old' },
            measurements: [{ scenario: 'receive', samples: 3, metrics: { 'rn:ttffMs': 300 } }],
        }).map(row => ({ ...row, ts: '2026-09-01T07:30:00.000Z' }));
        // With this run, the newest `BASELINE_RUNS` runs measure everything but `receive`.
        const since = Array.from({ length: BASELINE_RUNS - 1 }, (_, day) =>
            toIndexRows({ ...run, context: { ...context, runId: `17${10 + day}` } }).map(row => ({
                ...row,
                ts: `2026-09-${10 + day}T07:30:00.000Z`,
            })),
        ).flat();
        const log = jest.fn();

        buildUploadBundle([run], {
            existingIndex: { [indexKey(context)]: renderNdjson([...removed, ...since]) },
            sealBaseline: true,
            log,
        });

        expect(log).toHaveBeenCalledWith(
            expect.stringMatching(/^::warning::.*receive.*leaves the baseline/),
        );
    });

    it('appends to the index a branch already has', () => {
        const previous = renderNdjson(
            toIndexRows({ ...run, context: { ...context, runId: '1841' } }),
        );
        const index = buildUploadBundle([run], {
            existingIndex: { [indexKey(context)]: previous },
        }).find(file => file.path === indexKey(context));

        expect(parseNdjson(index?.body ?? '')).toHaveLength(4);
    });

    it('seals one baseline per platform, not one for whichever run came first', () => {
        // A web run and a desktop run of the same branch label their measurements identically
        // (`wallet-discovery [T3W1]`), so a single document would file one platform's numbers under
        // the other's key and drop the rest.
        const webMeasured: PerfRun = {
            context: { ...context, platform: 'web' },
            artifacts: [{ kind: 'flow-result', name: 'flow', body: '{}\n' }],
            measurements: [
                {
                    scenario: 'home',
                    samples: 1,
                    metrics: { 'lh:bootup-time': 12 },
                    artifact: 'flow',
                },
            ],
        };

        const baselines = buildUploadBundle([run, webMeasured], { sealBaseline: true }).filter(
            file => file.path.startsWith('baseline/'),
        );

        expect(baselines.map(file => file.path).toSorted()).toEqual([
            baselineKey('android', context.branch),
            baselineKey('web', context.branch),
        ]);

        const android = JSON.parse(
            baselines.find(file => file.path === baselineKey('android', context.branch))?.body ??
                '',
        );
        // The android baseline keeps android's numbers; the web run does not overwrite them.
        expect(android.measurements.home).toEqual({ 'rn:ttffMs': 412, 'rn:ttiMs': 980 });
    });

    it("appends each rolling index to its own history, not to a sibling platform's", () => {
        const webContext = { ...context, platform: 'web' as const };
        const webEmpty: PerfRun = { context: webContext, artifacts: [], measurements: [] };
        const androidHistory = renderNdjson(
            toIndexRows({ ...run, context: { ...context, runId: '1841' } }),
        );

        const files = buildUploadBundle([run, { ...webEmpty, measurements: run.measurements }], {
            existingIndex: { [indexKey(context)]: androidHistory },
        });
        const webIndex = files.find(file => file.path === indexKey(webContext));

        // Web has no history of its own yet, so it gets only this run's rows — android's history
        // belongs to android's file.
        expect(parseNdjson(webIndex?.body ?? '')).toHaveLength(2);
        expect(parseNdjson(webIndex?.body ?? '').every(row => row.platform === 'web')).toBe(true);
    });

    it("appends a pull request's later push to the runs it already had", () => {
        const prContext = { ...context, prNumber: '32587' };
        const previous = renderNdjson(
            toIndexRows({ ...run, context: { ...prContext, runId: '1841' } }),
        );
        const index = buildUploadBundle([{ ...run, context: prContext }], {
            existingIndex: { [indexKey(prContext)]: previous },
        }).find(file => file.path === indexKey(prContext));

        expect(parseNdjson(index?.body ?? '').map(row => row.run)).toEqual([
            '1841',
            '1841',
            '1842',
            '1842',
        ]);
    });
});
