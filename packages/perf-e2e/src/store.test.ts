import type { PerfRun, PerfRunContext } from './store';
import {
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
    platform: 'desktop',
    branch: 'feat/e2e-perf-metrics',
    commitId: 'ec599e58884046a48e76624c63a644663278b384',
    runId: '1842',
    runAttempt: '1',
    shard: '1',
    generatedAt: '2026-09-18T07:30:00.000Z',
};

const run: PerfRun = {
    context,
    artifacts: [{ kind: 'browser-report', name: 'report', body: '{"scenarios":[]}\n' }],
    measurements: [
        {
            scenario: 'home',
            samples: 3,
            metrics: { 'browser:totalBlockingTimeMs': 412, 'browser:interactionDurationMs': 980 },
            artifact: 'report',
        },
        {
            scenario: 'accounts',
            samples: 3,
            metrics: { 'browser:totalBlockingTimeMs': null },
            artifact: 'report',
        },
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
        expect(slugify('feat/e2e-perf-metrics')).toBe('feat__e2e-perf-metrics');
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
            'runs/desktop/feat__e2e-perf-metrics/ec599e58884046a48e76624c63a644663278b384/1842-1/shard-1/report.json',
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
            'index/desktop/pr/32587/index.ndjson',
        );
        expect(indexKey({ ...context, prNumber: '32587', shard: '2', runId: '1843' })).toBe(
            indexKey({ ...context, prNumber: '32587' }),
        );
    });

    it('appends branch runs to one rolling index per platform', () => {
        expect(indexKey({ ...context, branch: 'develop' })).toBe(
            'index/desktop/develop/index.ndjson',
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
        [{ platform: 'web', branch: 'release/26.11' }, '?platform=web&branch=release%2F26.11'],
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
            platform: 'desktop',
            scenario: 'home',
            shard: '1',
            samples: 3,
            metrics: { 'browser:totalBlockingTimeMs': 412, 'browser:interactionDurationMs': 980 },
            blob: { kind: 'browser-report', key: artifactKey(context, 'report') },
        });
    });

    it('labels a Lighthouse artifact by its own kind', () => {
        expect(toIndexRows(webRun)[0]?.blob?.kind).toBe('flow-result');
    });

    it('keeps an unmeasured metric as null rather than dropping it', () => {
        expect(toIndexRows(run)[1]?.metrics).toEqual({ 'browser:totalBlockingTimeMs': null });
    });

    it('marks a row from a profiled run, so a trend can keep the two populations apart', () => {
        const rows = toIndexRows({ ...run, context: { ...context, profiled: true } });

        expect(rows[0]?.profiled).toBe(true);
    });

    it("keeps a measurement's spread beside its median metrics", () => {
        const spread = { 'rn:ttiMs': { mean: 990, p75: 1010, p90: 1030 } };
        const rows = toIndexRows({
            ...run,
            measurements: run.measurements.map((measurement, index) =>
                index === 0 ? { ...measurement, spread } : measurement,
            ),
        });

        expect(rows[0]?.spread).toEqual(spread);
        expect(rows[0]?.metrics).toEqual({ 'rn:ttffMs': 412, 'rn:ttiMs': 980 });
    });

    it('writes no spread field for a measurement without one, nor for an empty one', () => {
        const rows = toIndexRows({
            ...run,
            measurements: [{ ...run.measurements[0]!, spread: {} }],
        });

        expect(rows[0]).not.toHaveProperty('spread');
        expect(toIndexRows(run)[1]).not.toHaveProperty('spread');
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
        expect(rows[0]?.metrics).toEqual({
            'browser:totalBlockingTimeMs': 412,
            'browser:interactionDurationMs': 980,
        });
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
        const other = toIndexRows({ ...run, context: { ...context, platform: 'web' } });

        expect(parseNdjson(appendIndexRows(existing, other))).toHaveLength(4);
    });

    it('starts a file that does not exist yet', () => {
        expect(parseNdjson(appendIndexRows('', toIndexRows(run)))).toHaveLength(2);
    });
});

describe('toBaselineDocument', () => {
    it('merges every shard into the document later runs are compared against', () => {
        expect(
            toBaselineDocument([run, { ...run, context: { ...context, shard: '2' } }]),
        ).toMatchObject({
            platform: 'desktop',
            run: '1842',
            measurements: {
                home: { 'browser:totalBlockingTimeMs': 412, 'browser:interactionDurationMs': 980 },
                accounts: { 'browser:totalBlockingTimeMs': null },
            },
        });
    });

    it('averages a scenario several shards measured, weighted by their samples', () => {
        const home = (samples: number, metrics: PerfRun['measurements'][number]['metrics']) => ({
            ...run,
            measurements: [{ scenario: 'home', samples, metrics }],
        });

        expect(
            toBaselineDocument([
                home(3, {
                    'browser:totalBlockingTimeMs': 400,
                    'browser:interactionDurationMs': null,
                }),
                home(1, {
                    'browser:totalBlockingTimeMs': 800,
                    'browser:interactionDurationMs': 900,
                    'browser:longTaskCount': 12,
                }),
            ])?.measurements,
        ).toEqual({
            home: {
                'browser:totalBlockingTimeMs': 500,
                'browser:interactionDurationMs': 900,
                'browser:longTaskCount': 12,
            },
        });
    });

    it('keys a variant separately', () => {
        expect(Object.keys(toBaselineDocument([webRun])?.measurements ?? {})).toEqual([
            'wallet-discovery [T3W1]',
        ]);
    });

    it('seals only untraced measurements, which is how pull requests measure', () => {
        const tracedShard: PerfRun = {
            ...run,
            context: { ...context, shard: '2', profiled: true },
            measurements: [
                { scenario: 'home', samples: 1, metrics: { 'browser:totalBlockingTimeMs': 9000 } },
            ],
        };
        const partlyTraced: PerfRun = {
            ...run,
            context: { ...context, shard: '3' },
            measurements: [
                {
                    scenario: 'home',
                    samples: 1,
                    metrics: { 'browser:totalBlockingTimeMs': 9000 },
                    profiled: true,
                },
            ],
        };

        expect(toBaselineDocument([run, tracedShard, partlyTraced])?.measurements).toEqual({
            home: { 'browser:totalBlockingTimeMs': 412, 'browser:interactionDurationMs': 980 },
            accounts: { 'browser:totalBlockingTimeMs': null },
        });
    });

    it('dates the baseline by a run it was sealed from, not by a traced one', () => {
        const traced: PerfRun = {
            ...run,
            context: {
                ...context,
                shard: '0',
                profiled: true,
                generatedAt: '2026-09-18T06:00:00Z',
            },
        };

        expect(toBaselineDocument([traced, run])?.updatedAt).toBe(context.generatedAt);
    });

    it('seals nothing when nothing untraced was measured', () => {
        expect(toBaselineDocument([])).toBeNull();
        expect(toBaselineDocument([{ ...run, measurements: [] }])).toBeNull();
        expect(
            toBaselineDocument([{ ...run, context: { ...context, profiled: true } }]),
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

    it('seals the baseline only when asked', () => {
        expect(buildUploadBundle([run]).map(file => file.path)).not.toContain(
            baselineKey('desktop', context.branch),
        );
        expect(buildUploadBundle([run], { sealBaseline: true }).map(file => file.path)).toContain(
            baselineKey('desktop', context.branch),
        );
    });

    it('keeps the previous baseline when a run measured nothing untraced', () => {
        const traced = { ...run, context: { ...context, profiled: true } };
        const paths = buildUploadBundle([traced], { sealBaseline: true }).map(file => file.path);

        expect(paths).not.toContain(baselineKey('desktop', context.branch));
        expect(paths).toContain(indexKey(context));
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
            baselineKey('desktop', context.branch),
            baselineKey('web', context.branch),
        ]);

        const desktop = JSON.parse(
            baselines.find(file => file.path === baselineKey('desktop', context.branch))?.body ??
                '',
        );
        // The desktop baseline keeps desktop's numbers; the web run does not overwrite them.
        expect(desktop.measurements.home).toEqual({
            'browser:totalBlockingTimeMs': 412,
            'browser:interactionDurationMs': 980,
        });
    });

    it("appends each rolling index to its own history, not to a sibling platform's", () => {
        const webContext = { ...context, platform: 'web' as const };
        const webEmpty: PerfRun = { context: webContext, artifacts: [], measurements: [] };
        const desktopHistory = renderNdjson(
            toIndexRows({ ...run, context: { ...context, runId: '1841' } }),
        );

        const files = buildUploadBundle([run, { ...webEmpty, measurements: run.measurements }], {
            existingIndex: { [indexKey(context)]: desktopHistory },
        });
        const webIndex = files.find(file => file.path === indexKey(webContext));

        // Web has no history of its own yet, so it gets only this run's rows — desktop's history
        // belongs to desktop's file.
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
