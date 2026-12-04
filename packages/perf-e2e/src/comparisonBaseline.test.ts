import { BROWSER_METRIC_PREFIX } from './browserHistory';
import { compareScenario } from './compare';
import { COMMITTED_BASELINE_SOURCE, loadComparisonBaselines } from './comparisonBaseline';
import { formatCommentSection } from './markdown';
import { buildJsonReport } from './report';
import type { PerfBaselineDocument } from './store';
import type { Baselines, PerfMetrics } from './types';

const committed: Baselines = {
    'wallet-discovery': { totalBlockingTimeMs: 400, longTaskCount: 20 },
};

const sealed: PerfBaselineDocument = {
    updatedAt: '2026-12-04T00:00:00.000Z',
    platform: 'desktop',
    branch: 'develop',
    commitId: 'abc1234',
    run: '1',
    untraced: true,
    measurements: {
        'wallet-discovery [T3W1]': { [`${BROWSER_METRIC_PREFIX}:totalBlockingTimeMs`]: 600 },
    },
};

const served = (status: number, body = '') => {
    const fetchImpl = jest.fn((_url: string) =>
        Promise.resolve({ ok: status < 300, status, text: () => Promise.resolve(body) }),
    );

    return fetchImpl;
};

describe('loadComparisonBaselines', () => {
    it("reads develop's sealed baseline over the committed numbers", async () => {
        const fetchImpl = served(200, JSON.stringify(sealed));

        const { baselines, source, servedLabels } = await loadComparisonBaselines({
            platform: 'desktop',
            committed,
            fetchImpl,
        });

        expect(fetchImpl).toHaveBeenCalledWith(
            'https://dev.suite.sldev.cz/e2e/perf/v1/baseline/desktop/develop/latest.json',
            expect.anything(),
        );
        expect(source).toBe('develop');
        // Develop's number over the committed scenario-wide entry it would otherwise fall back to.
        expect(baselines['wallet-discovery [T3W1]']).toEqual({
            totalBlockingTimeMs: 600,
            longTaskCount: 20,
        });
        expect(baselines['wallet-discovery']).toEqual(committed['wallet-discovery']);
        expect(servedLabels).toEqual(new Set(['wallet-discovery [T3W1]']));
    });

    it.each([
        ['absent', () => served(404)],
        ['unreadable', () => served(200, '{not json')],
        ['null measurements', () => served(200, JSON.stringify({ ...sealed, measurements: null }))],
        [
            'a null label',
            () =>
                served(
                    200,
                    JSON.stringify({ ...sealed, measurements: { 'wallet-discovery': null } }),
                ),
        ],
        ['unreachable', () => jest.fn(() => Promise.reject(new Error('offline')))],
    ])('keeps the committed numbers when the baseline is %s', async (_, fetchImpl) => {
        await expect(
            loadComparisonBaselines({ platform: 'desktop', committed, fetchImpl: fetchImpl() }),
        ).resolves.toEqual({
            baselines: committed,
            source: COMMITTED_BASELINE_SOURCE,
            servedLabels: new Set(),
        });
    });

    it('ignores a baseline sealed before only untraced runs counted', async () => {
        const { untraced: _, ...legacy } = sealed;

        await expect(
            loadComparisonBaselines({
                platform: 'desktop',
                committed,
                fetchImpl: served(200, JSON.stringify(legacy)),
            }),
        ).resolves.toMatchObject({ baselines: committed, source: COMMITTED_BASELINE_SOURCE });
    });

    it('keeps a committed number the served row leaves null', async () => {
        const withNull: PerfBaselineDocument = {
            ...sealed,
            measurements: {
                'wallet-discovery [T3W1]': {
                    [`${BROWSER_METRIC_PREFIX}:totalBlockingTimeMs`]: 600,
                    [`${BROWSER_METRIC_PREFIX}:longTaskCount`]: null,
                },
            },
        };

        const { baselines } = await loadComparisonBaselines({
            platform: 'desktop',
            committed,
            fetchImpl: served(200, JSON.stringify(withNull)),
        });

        expect(baselines['wallet-discovery [T3W1]']?.longTaskCount).toBe(20);
    });

    it('does not count a served row with no in-page number as read against develop', async () => {
        const withoutBrowserNumbers: PerfBaselineDocument = {
            ...sealed,
            measurements: {
                'wallet-discovery [T3W1]': { 'lh:total-blocking-time': 1290 },
                'account-switch [T3W1]': { [`${BROWSER_METRIC_PREFIX}:longTaskCount`]: null },
            },
        };

        const { servedLabels } = await loadComparisonBaselines({
            platform: 'desktop',
            committed,
            fetchImpl: served(200, JSON.stringify(withoutBrowserNumbers)),
        });

        expect(servedLabels).toEqual(new Set());
    });

    it('does not reach the store outside CI, where no platform is named', async () => {
        const fetchImpl = served(200, JSON.stringify(sealed));

        await loadComparisonBaselines({ platform: null, committed, fetchImpl });

        expect(fetchImpl).not.toHaveBeenCalled();
    });
});

// The path a pull request run takes: the served baseline, the comparison the reporter builds, the
// line it writes into the pull request comment.
describe('a pull request run read against develop', () => {
    it("names the flow, the metric and its change against develop's sealed numbers", async () => {
        const { baselines, source } = await loadComparisonBaselines({
            platform: 'desktop',
            committed,
            fetchImpl: served(200, JSON.stringify(sealed)),
        });
        const current: PerfMetrics = {
            totalBlockingTimeMs: 720,
            longTaskCount: 20,
            longestTaskMs: null,
            reactCommitCount: null,
            interactionDurationMs: null,
        };
        const report = buildJsonReport(
            compareScenario('wallet-discovery', current, baselines['wallet-discovery [T3W1]'], {}),
        );

        const section = formatCommentSection(
            [{ key: 'wallet-discovery [T3W1]', runs: 3, report, baselineSource: source }],
            { heading: 'desktop / group 1', baselineSource: source },
        );

        expect(section.split('\n').slice(0, 2)).toEqual([
            '- desktop / group 1: 1/1 flows within limits · vs develop: 1 worse, 0 better',
            '  - ▲ +20 % `wallet-discovery [T3W1]` Total Blocking Time: 720 ms',
        ]);
    });
});
