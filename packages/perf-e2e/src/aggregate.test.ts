import { aggregateSamples, groupSamples, median, percentile, spreadOf } from './aggregate';
import type { MeasuredSample } from './aggregate';
import { type PerfMetrics } from './types';

const sample = (overrides: Partial<PerfMetrics> = {}): PerfMetrics => ({
    totalBlockingTimeMs: 0,
    longTaskCount: 0,
    longestTaskMs: 0,
    reactCommitCount: 0,
    interactionDurationMs: 0,
    ...overrides,
});

describe('median', () => {
    it('returns the middle value for odd-length input', () => {
        expect(median([90, 10, 50])).toBe(50);
    });

    it('averages the two middle values for even-length input', () => {
        expect(median([10, 20, 30, 40])).toBe(25);
    });

    it('is robust to a single outlier', () => {
        expect(median([100, 105, 110, 5000])).toBe(107.5);
    });

    it('throws on empty input', () => {
        expect(() => median([])).toThrow();
    });
});

describe('percentile', () => {
    it('interpolates between the nearest ranks', () => {
        expect(percentile([100, 300, 900], 75)).toBe(600);
        expect(percentile([100, 300, 900], 90)).toBe(780);
        expect(percentile([300, 100, 900], 50)).toBe(300);
    });

    it('takes the fastest and the slowest sample at the ends, whatever the input order', () => {
        expect(percentile([900, 100, 300], 0)).toBe(100);
        expect(percentile([900, 100, 300], 100)).toBe(900);
    });

    it('returns the only sample for every percentile', () => {
        expect(percentile([42], 90)).toBe(42);
    });

    it('throws on empty input', () => {
        expect(() => percentile([], 90)).toThrow();
    });
});

describe('spreadOf', () => {
    it('gives the mean, p75 and p90 of each metric, rounded like the median', () => {
        const spread = spreadOf([
            sample({ totalBlockingTimeMs: 100 }),
            sample({ totalBlockingTimeMs: 900 }),
            sample({ totalBlockingTimeMs: 301 }),
        ]);

        expect(spread.totalBlockingTimeMs).toEqual({ mean: 434, p75: 601, p90: 780 });
    });

    it('has no spread for a single sample', () => {
        expect(spreadOf([sample({ totalBlockingTimeMs: 100 })])).toEqual({});
    });

    it('leaves out a metric measured in fewer than two samples', () => {
        const spread = spreadOf([
            sample({ interactionDurationMs: null, longTaskCount: 2 }),
            sample({ interactionDurationMs: 2500, longTaskCount: 4 }),
        ]);

        expect(spread).not.toHaveProperty('interactionDurationMs');
        expect(spread.longTaskCount).toEqual({ mean: 3, p75: 4, p90: 4 });
    });

    it('skips a sample read back without the metric, as aggregateSamples does', () => {
        const { longTaskCount: _, ...withoutLongTasks } = sample();
        const samples = [
            withoutLongTasks as PerfMetrics,
            sample({ longTaskCount: 2 }),
            sample({ longTaskCount: 4 }),
        ];

        expect(spreadOf(samples).longTaskCount).toEqual({ mean: 3, p75: 4, p90: 4 });
        expect(aggregateSamples(samples).longTaskCount).toBe(3);
    });
});

describe('aggregateSamples', () => {
    it('computes per-metric medians rounded to integers', () => {
        const samples = [
            sample({ totalBlockingTimeMs: 100, reactCommitCount: 6 }),
            sample({ totalBlockingTimeMs: 120, reactCommitCount: 7 }),
            sample({ totalBlockingTimeMs: 900, reactCommitCount: 8 }),
        ];
        const result = aggregateSamples(samples);
        expect(result.totalBlockingTimeMs).toBe(120);
        expect(result.reactCommitCount).toBe(7);
    });

    it('throws on empty input', () => {
        expect(() => aggregateSamples([])).toThrow();
    });

    // A metric can read null where the environment cannot measure it, and a null must not be
    // averaged in as a zero — that would report an unmeasured metric as a fast one.
    it('yields null for a metric that is unavailable in every sample', () => {
        const samples = [sample({ longestTaskMs: null }), sample({ longestTaskMs: null })];
        expect(aggregateSamples(samples).longestTaskMs).toBeNull();
    });

    it('ignores null samples when some runs measured the metric', () => {
        const samples = [
            sample({ longestTaskMs: null }),
            sample({ longestTaskMs: 100 }),
            sample({ longestTaskMs: 200 }),
        ];
        expect(aggregateSamples(samples).longestTaskMs).toBe(150);
    });
});

describe('groupSamples', () => {
    const measured = (overrides: Partial<MeasuredSample> = {}): MeasuredSample => ({
        project: 'T3W1',
        scenario: 'wallet-discovery',
        metrics: sample(),
        profiled: false,
        ...overrides,
    });

    it('takes one median over the repeats and retries of a test', () => {
        const grouped = groupSamples([
            measured({ metrics: sample({ totalBlockingTimeMs: 900 }) }),
            measured({ metrics: sample({ totalBlockingTimeMs: 100 }) }),
            measured({ metrics: sample({ totalBlockingTimeMs: 300 }) }),
        ]);

        expect(grouped).toHaveLength(1);
        expect(grouped[0]?.samples).toHaveLength(3);
        expect(grouped[0]?.median.totalBlockingTimeMs).toBe(300);
    });

    it('keeps device models and scenarios apart', () => {
        const grouped = groupSamples([
            measured(),
            measured({ project: 'T3T1' }),
            measured({ scenario: 'account-switch' }),
        ]);

        expect(grouped).toHaveLength(3);
    });

    it('marks the measurement profiled when any of its samples was traced', () => {
        const [group] = groupSamples([measured(), measured({ profiled: true }), measured()]);

        expect(group?.profiled).toBe(true);
    });
});
