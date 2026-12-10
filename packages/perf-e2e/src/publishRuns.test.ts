import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { PERF_REPORT_MARKER } from './markdown';
import {
    listPublishedPlatforms,
    listShardDirectories,
    publishFromCi,
    publishRuns,
    resolveRunIdentity,
} from './publishRuns';
import type { PerfIndexRow, PerfRun, PerfRunContext } from './store';
import { BASELINE_RUNS, buildUploadBundle, indexKey, renderNdjson } from './store';

describe('resolveRunIdentity', () => {
    it('takes the branch under test from a pull request, not the merge ref', () => {
        expect(
            resolveRunIdentity({
                GITHUB_HEAD_REF: 'feat/thing',
                GITHUB_REF_NAME: '32587/merge',
                GITHUB_SHA: 'aaa',
                PERF_COMMIT_ID: 'bbb',
                GITHUB_RUN_ID: '9',
                GITHUB_RUN_ATTEMPT: '2',
                PERF_PR_NUMBER: '32587',
            }),
        ).toEqual({
            branch: 'feat/thing',
            commitId: 'bbb',
            runId: '9',
            runAttempt: '2',
            prNumber: '32587',
        });
    });

    it('falls back to the pushed branch and the run defaults', () => {
        expect(resolveRunIdentity({ GITHUB_REF_NAME: 'develop', GITHUB_SHA: 'aaa' })).toEqual({
            branch: 'develop',
            commitId: 'aaa',
            runId: 'local',
            runAttempt: '1',
        });
    });

    it('publishes nothing outside CI, where there is no branch', () => {
        expect(resolveRunIdentity({})).toBeNull();
    });
});

describe('listShardDirectories', () => {
    let root: string;

    beforeEach(() => {
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-artifacts-'));
    });

    afterEach(() => {
        fs.rmSync(root, { recursive: true, force: true });
    });

    it('lists matching artifact directories in shard order, ignoring the rest', () => {
        ['report-2', 'report-1', 'unrelated'].forEach(name => fs.mkdirSync(path.join(root, name)));
        fs.writeFileSync(path.join(root, 'report-3'), '');

        expect(listShardDirectories(root, /^report-(.+)$/)).toEqual([
            { shard: '1', directory: path.join(root, 'report-1') },
            { shard: '2', directory: path.join(root, 'report-2') },
        ]);
    });

    it('lists every shard when the pattern carries a global flag', () => {
        ['report-1', 'report-2', 'report-3', 'report-4'].forEach(name =>
            fs.mkdirSync(path.join(root, name)),
        );

        expect(listShardDirectories(root, /^report-(.+)$/g).map(({ shard }) => shard)).toEqual([
            '1',
            '2',
            '3',
            '4',
        ]);
    });

    it('returns nothing when no artifact was downloaded', () => {
        expect(listShardDirectories(path.join(root, 'missing'), /^report-(.+)$/)).toEqual([]);
    });
});

const run: PerfRun = {
    context: {
        platform: 'web',
        branch: 'develop',
        commitId: 'aaa',
        runId: '9',
        runAttempt: '1',
        shard: '1',
        generatedAt: '2026-10-20T00:00:00.000Z',
    },
    artifacts: [{ kind: 'browser-report', name: 'history', body: '{}' }],
    measurements: [
        {
            scenario: 'wallet-discovery',
            samples: 1,
            metrics: { 'browser:longTaskCount': 3 },
            artifact: 'history',
        },
    ],
};

const runWith = (context: Partial<PerfRunContext>): PerfRun => ({
    ...run,
    context: { ...run.context, ...context },
});

const respond = (status: number, text = '') =>
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: status < 300,
        status,
        text: () => Promise.resolve(text),
    } as Response);

describe('publishRuns', () => {
    const rollingIndex = indexKey(run.context);

    let bundleRoot: string;

    beforeEach(() => {
        bundleRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-upload-'));
    });

    afterEach(() => {
        fs.rmSync(bundleRoot, { recursive: true, force: true });
        jest.restoreAllMocks();
    });

    it.each([
        ['a branch', run],
        ['a pull request', runWith({ prNumber: '35380' })],
    ])('appends %s run to the history it read back', async (_, published) => {
        respond(200, '{"scenario":"older"}\n');

        const outcome = await publishRuns({ runs: [published], bundleRoot, log: () => {} });
        const index = fs.readFileSync(path.join(bundleRoot, indexKey(published.context)), 'utf8');

        expect(outcome.status).toBe('written');
        expect(index.split('\n').filter(Boolean)).toHaveLength(2);
    });

    it('starts a history that does not exist yet', async () => {
        respond(404);

        await publishRuns({ runs: [run], bundleRoot, log: () => {} });

        expect(fs.existsSync(path.join(bundleRoot, rollingIndex))).toBe(true);
    });

    it('says so when a sealing run keeps the previous baseline', async () => {
        respond(404);
        const traced = { ...run, context: { ...run.context, profiled: true } };
        const log = jest.fn();

        const outcome = await publishRuns({ runs: [traced], bundleRoot, sealBaseline: true, log });

        expect(outcome.status).toBe('written');
        expect(outcome.status === 'written' && outcome.files.map(file => file.path)).not.toEqual(
            expect.arrayContaining([expect.stringMatching(/^baseline\//)]),
        );
        expect(log).toHaveBeenCalledWith(
            `[performance] No untraced ${run.context.platform} row to seal from; its previous baseline stays.`,
        );
    });

    it('seals without that note when something untraced was measured', async () => {
        respond(404);
        const log = jest.fn();

        await publishRuns({ runs: [run], bundleRoot, sealBaseline: true, log });

        expect(log).not.toHaveBeenCalledWith(expect.stringContaining('previous baseline stays'));
    });

    it('seals from the history it read back, not from this run alone', async () => {
        const yesterday = {
            ts: '2026-10-19T00:00:00.000Z',
            platform: 'web',
            branch: 'develop',
            commitId: 'yesterday',
            run: '8',
            attempt: '1',
            shard: '1',
            scenario: 'account-switch',
            samples: 3,
            metrics: { 'browser:longTaskCount': 1 },
        };
        respond(200, `${JSON.stringify(yesterday)}\n`);

        const outcome = await publishRuns({ runs: [run], bundleRoot, sealBaseline: true });
        const baseline = JSON.parse(
            fs.readFileSync(path.join(bundleRoot, 'baseline/web/develop/latest.json'), 'utf8'),
        );

        expect(outcome.status).toBe('written');
        expect(Object.keys(baseline.measurements).toSorted()).toEqual([
            'account-switch',
            'wallet-discovery',
        ]);
    });

    it('does not seal a platform whose history it could not read', async () => {
        respond(503);
        const log = jest.fn();

        const outcome = await publishRuns({ runs: [run], bundleRoot, sealBaseline: true, log });

        expect(outcome.status).toBe('written');
        expect(outcome.status === 'written' && outcome.files.map(file => file.path)).not.toEqual(
            expect.arrayContaining([expect.stringMatching(/^baseline\//)]),
        );
        expect(log).toHaveBeenCalledWith(
            `[performance] Could not read the ${run.context.platform} index to seal from; its previous baseline stays.`,
        );
    });

    it('warns about a scenario the history it read back no longer measures', async () => {
        const removed: PerfIndexRow = {
            ts: '2026-09-30T00:00:00.000Z',
            platform: 'web',
            branch: 'develop',
            commitId: 'old',
            run: '1',
            attempt: '1',
            shard: '1',
            scenario: 'removed-scenario',
            samples: 3,
            metrics: { 'browser:longTaskCount': 1 },
        };
        // With this run, the newest `BASELINE_RUNS` runs measure only `home`.
        const since = Array.from({ length: BASELINE_RUNS - 1 }, (_, day) => ({
            ...removed,
            ts: `2026-10-0${day + 1}T00:00:00.000Z`,
            run: `${day + 2}`,
            scenario: 'home',
        }));
        respond(200, renderNdjson([removed, ...since]));
        const log = jest.fn();

        await publishRuns({ runs: [run], bundleRoot, sealBaseline: true, log });

        expect(log).toHaveBeenCalledWith(
            expect.stringMatching(/^::warning::.*removed-scenario.*leaves the baseline/),
        );
    });

    it.each([
        ['a server error', () => respond(503)],
        [
            'a timeout',
            () => jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('timeout')),
        ],
    ])(
        'leaves the history alone after %s, instead of overwriting it with one run',
        async (_, fail) => {
            fail();
            const log = jest.fn();

            const outcome = await publishRuns({ runs: [run], bundleRoot, log });

            expect(fs.existsSync(path.join(bundleRoot, rollingIndex))).toBe(false);
            expect(outcome.status === 'written' && outcome.files.map(file => file.path)).toEqual([
                expect.stringMatching(/^runs\//),
            ]);
            expect(log).toHaveBeenCalledWith(expect.stringMatching(/^::warning::/));
        },
    );
});

describe('listPublishedPlatforms', () => {
    it('links a pull request per platform and counts its measurements across shards', () => {
        const runs = [
            runWith({ prNumber: '35380' }),
            runWith({ platform: 'desktop', prNumber: '35380' }),
            runWith({ platform: 'desktop', prNumber: '35380', shard: '2' }),
        ];

        expect(listPublishedPlatforms(runs, buildUploadBundle(runs))).toEqual([
            {
                platform: 'web',
                measurementCount: 1,
                dashboardUrl: expect.stringMatching(/\?platform=web&pr=35380$/),
            },
            {
                platform: 'desktop',
                measurementCount: 2,
                dashboardUrl: expect.stringMatching(/\?platform=desktop&pr=35380$/),
            },
        ]);
    });

    it('links a branch run to its branch trend', () => {
        expect(listPublishedPlatforms([run], buildUploadBundle([run]))[0]?.dashboardUrl).toMatch(
            /\?platform=web&branch=develop$/,
        );
    });

    it('links a branch by the slug its index is filed under', () => {
        const branchRun = runWith({ branch: 'feat/foo+bar' });

        expect(
            listPublishedPlatforms([branchRun], buildUploadBundle([branchRun]))[0]?.dashboardUrl,
        ).toMatch(/\?platform=web&branch=feat__foo-bar$/);
    });

    it('leaves out a platform whose index this bundle does not write', () => {
        expect(listPublishedPlatforms([run], [])).toEqual([]);
    });
});

describe('publishFromCi', () => {
    const originalEnv = process.env;

    let log: jest.SpyInstance;
    let root: string;

    beforeEach(() => {
        log = jest.spyOn(console, 'log').mockImplementation(() => {});
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'perf-ci-'));
    });

    afterEach(() => {
        process.env = originalEnv;
        fs.rmSync(root, { recursive: true, force: true });
        jest.restoreAllMocks();
    });

    it('does not collect runs outside CI', async () => {
        process.env = {};
        const collectRuns = jest.fn(() => []);

        await publishFromCi(collectRuns);

        expect(collectRuns).not.toHaveBeenCalled();
    });

    it('never throws, so publishing cannot fail the job', async () => {
        process.env = { GITHUB_REF_NAME: 'develop', GITHUB_SHA: 'aaa' };

        await expect(
            publishFromCi(() => {
                throw new Error('broken artifact');
            }),
        ).resolves.toBeUndefined();
        expect(log).toHaveBeenCalledWith('[performance] Publishing failed: broken artifact');
    });

    describe('on a pull request', () => {
        const prRun = runWith({ prNumber: '35380' });
        const readSummary = () => fs.readFileSync(path.join(root, 'summary.md'), 'utf8');

        beforeEach(() => {
            process.env = {
                GITHUB_HEAD_REF: 'feat/thing',
                GITHUB_SHA: 'aaa',
                PERF_PR_NUMBER: '35380',
                PERF_BUNDLE_DIR: path.join(root, 'bundle'),
                GITHUB_STEP_SUMMARY: path.join(root, 'summary.md'),
            };
            respond(404);
        });

        it('links the results once per platform, from the comment and the job summary', async () => {
            const upsertPrComment = jest.fn().mockResolvedValue('created');

            await publishFromCi(() => [prRun], { upsertPrComment });
            const [{ buildBody, holdsOwnContent, ...params }] = upsertPrComment.mock.calls[0];
            // Built over its own output, as a later push would: the line is replaced, not added.
            const body = buildBody(buildBody(undefined));

            expect(params).toEqual({ marker: PERF_REPORT_MARKER, createIfMissing: true });
            expect(body.match(/platform=web&pr=35380/g)).toHaveLength(1);
            expect(holdsOwnContent(body)).toBe(true);
            expect(holdsOwnContent('')).toBe(false);
            expect(readSummary()).toContain('platform=web&pr=35380');
        });

        it('says in the job summary when nothing was published, and does not comment', async () => {
            const upsertPrComment = jest.fn();

            await publishFromCi(() => [], { upsertPrComment });

            expect(readSummary()).toContain('Nothing published');
            expect(upsertPrComment).not.toHaveBeenCalled();
        });

        it('does not comment on a branch run', async () => {
            const upsertPrComment = jest.fn();
            delete process.env.PERF_PR_NUMBER;

            await publishFromCi(() => [run], { upsertPrComment });

            expect(upsertPrComment).not.toHaveBeenCalled();
        });

        it('never fails the job over a comment it could not write', async () => {
            const upsertPrComment = jest.fn().mockRejectedValue(new Error('403'));

            await expect(
                publishFromCi(() => [prRun], { upsertPrComment }),
            ).resolves.toBeUndefined();
            expect(log).toHaveBeenCalledWith(
                '[performance] Could not link the results on the pull request: 403',
            );
        });
    });
});
