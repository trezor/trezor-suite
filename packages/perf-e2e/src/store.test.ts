import type { PerfIndexRow, PerfRun, PerfRunContext } from './store';
import {
    BASELINE_COMMITS,
    BASELINE_MAX_AGE_DAYS,
    appendIndexRows,
    artifactKey,
    baselineKey,
    buildUploadBundle,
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

    it('gives each shard of a pull request its own immutable index file', () => {
        expect(indexKey({ ...context, prNumber: '32587' })).toBe(
            'index/android/pr/32587/1842-1-1.ndjson',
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

    it('takes the median of the newest commits, so one noisy night is not the reference', () => {
        // Newest first; the two oldest fall outside the newest seven.
        const values = [100, 900, 300, 500, 700, 200, 600, 5000, 5000];
        const rows = values.map((value, day) =>
            row({ ts: daysAgo(day), commitId: `c${day}`, metrics: { 'rn:ttffMs': value } }),
        );

        const { document } = toBaselineDocument(rows, sealer);

        expect(document?.measurements.home).toEqual({ 'rn:ttffMs': 500 });
        expect(document?.sources?.home).toEqual({
            commitId: 'c0',
            measuredAt: daysAgo(0),
            commits: BASELINE_COMMITS,
            samples: 3 * BASELINE_COMMITS,
        });
    });

    it('counts a commit once, averaging the shards that measured it by their samples', () => {
        const { document } = toBaselineDocument(
            [
                row({ shard: '1', samples: 3, metrics: { 'rn:ttffMs': 400 } }),
                row({ shard: '2', samples: 1, metrics: { 'rn:ttffMs': 800 } }),
            ],
            sealer,
        );

        expect(document?.measurements.home).toEqual({ 'rn:ttffMs': 500 });
        expect(document?.sources?.home).toMatchObject({ commits: 1, samples: 4 });
    });

    it('keeps a scenario this run missed, from its earlier rows', () => {
        const { document, dropped } = toBaselineDocument(
            [
                row({ commitId: 'c8', ts: daysAgo(3), scenario: 'accounts' }),
                row({ commitId: 'c9' }),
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

    it('drops a scenario measured untraced only before the window, and names it', () => {
        const { document, dropped } = toBaselineDocument(
            [
                row(),
                row({
                    scenario: 'accounts',
                    commitId: 'old',
                    ts: daysAgo(BASELINE_MAX_AGE_DAYS + 1),
                }),
                // Traced only: it never had an untraced value to lose.
                row({ scenario: 'flow', profiled: true }),
            ],
            sealer,
        );

        expect(Object.keys(document?.measurements ?? {})).toEqual(['home']);
        expect(dropped).toEqual(['accounts']);
    });

    it('stops naming a dropped scenario one window after it left', () => {
        const { dropped } = toBaselineDocument(
            [row(), row({ scenario: 'renamed', ts: daysAgo(3 * BASELINE_MAX_AGE_DAYS) })],
            sealer,
        );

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

    it('seals nothing when no untraced row is recent enough', () => {
        expect(toBaselineDocument([], sealer).document).toBeNull();
        expect(toBaselineDocument([row({ profiled: true })], sealer).document).toBeNull();
        expect(
            toBaselineDocument([row({ ts: daysAgo(BASELINE_MAX_AGE_DAYS + 1) })], sealer).document,
        ).toBeNull();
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

    it('gives each shard of a pull request its own index file', () => {
        const prContext = { ...context, prNumber: '32587' };
        const runs = [
            { ...run, context: prContext },
            { ...run, context: { ...prContext, shard: '2' } },
        ];

        expect(buildUploadBundle(runs).filter(file => file.path.includes('/pr/'))).toHaveLength(2);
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

    it('warns about a scenario that left the window', () => {
        const longAgo = toIndexRows({
            ...run,
            context: { ...context, runId: '1700', commitId: 'old' },
            measurements: [{ scenario: 'receive', samples: 3, metrics: { 'rn:ttffMs': 300 } }],
        }).map(row => ({ ...row, ts: '2026-08-30T07:30:00.000Z' }));
        const log = jest.fn();

        buildUploadBundle([run], {
            existingIndex: { [indexKey(context)]: renderNdjson(longAgo) },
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

    it('never appends for a pull request, whose file is its own', () => {
        const prContext = { ...context, prNumber: '32587' };
        const previous = renderNdjson(toIndexRows({ ...run, context: prContext }));
        const index = buildUploadBundle([{ ...run, context: prContext }], {
            existingIndex: { [indexKey(prContext)]: previous },
        }).find(file => file.path === indexKey(prContext));

        expect(parseNdjson(index?.body ?? '')).toHaveLength(2);
    });
});
