import { METRIC_KEYS } from './config';
import { type PerfMetrics } from './types';

/**
 * Median rather than mean: performance samples are skewed by occasional outliers (GC pauses,
 * background CI load).
 */
export const median = (values: readonly number[]): number => {
    if (values.length === 0) {
        throw new Error('Cannot compute median of an empty sample set');
    }

    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
        const lower = sorted[mid - 1];
        const upper = sorted[mid];

        // Guarded for noUncheckedIndexedAccess; both are defined for a non-empty even-length array.
        return lower !== undefined && upper !== undefined ? (lower + upper) / 2 : 0;
    }

    return sorted[mid] ?? 0;
};

/**
 * Linear interpolation between the two nearest ranks, the same rule a spreadsheet's PERCENTILE.INC
 * uses: p0 is the fastest sample, p100 the slowest.
 */
export const percentile = (values: readonly number[], p: number): number => {
    if (values.length === 0) {
        throw new Error('Cannot compute a percentile of an empty sample set');
    }

    const sorted = [...values].sort((a, b) => a - b);
    const rank = (Math.min(Math.max(p, 0), 100) / 100) * (sorted.length - 1);
    const lower = sorted[Math.floor(rank)] ?? 0;
    const upper = sorted[Math.ceil(rank)] ?? lower;

    return lower + (upper - lower) * (rank - Math.floor(rank));
};

/** How one metric spread over a measurement's samples, beside the median the row carries. */
export type MetricSpread = { mean: number; p75: number; p90: number };

export type PerfSpread = Partial<Record<keyof PerfMetrics, MetricSpread>>;

/**
 * The mean, p75 and p90 of every metric measured in at least two samples: one sample has no spread.
 * With the three samples the nightly takes, p75 and p90 lie between the median and the slowest
 * sample, closer to the latter; they become informative as the sample count grows.
 */
export const spreadOf = (samples: readonly PerfMetrics[]): PerfSpread => {
    const spread: PerfSpread = {};

    for (const key of METRIC_KEYS) {
        const values = samples
            .map(sample => sample[key])
            .filter((value): value is number => value !== null);

        if (values.length >= 2) {
            spread[key] = {
                mean: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length),
                p75: Math.round(percentile(values, 75)),
                p90: Math.round(percentile(values, 90)),
            };
        }
    }

    return spread;
};

/**
 * Reduce N samples of a scenario into a single set of per-metric medians, so that a retried test is
 * judged on its median rather than on its worst attempt.
 */
export const aggregateSamples = (samples: readonly PerfMetrics[]): PerfMetrics => {
    if (samples.length === 0) {
        throw new Error('Cannot aggregate an empty set of samples');
    }

    const aggregated = {} as PerfMetrics;
    for (const key of METRIC_KEYS) {
        // Drop unavailable (null) samples; a metric is null only if it was unavailable in every run.
        const values = samples
            .map(sample => sample[key])
            .filter((value): value is number => value !== null);
        aggregated[key] = values.length > 0 ? Math.round(median(values)) : null;
    }

    return aggregated;
};

/** One scenario as one attempt of one test measured it. */
export type MeasuredSample = {
    /** The Playwright project, i.e. the device model. */
    project: string;
    /** Which test measured it. Its retries and repeats share this. */
    test: string;
    scenario: string;
    metrics: PerfMetrics;
    /** Lighthouse was attached while this sample was measured. */
    profiled: boolean;
};

export type SampledMeasurement = {
    scenario: string;
    project: string;
    samples: PerfMetrics[];
    median: PerfMetrics;
    /** One traced sample is enough to lift the median. */
    profiled: boolean;
};

/**
 * The retries and repeats of a test measure the same thing, so their samples share one median. A
 * different device model is a different measurement: grouping by scenario alone would average a
 * slow model with a fast one and hide a breach in the middle.
 */
export const groupSamples = (measured: readonly MeasuredSample[]): SampledMeasurement[] => {
    const groups = new Map<string, Omit<SampledMeasurement, 'median'>>();

    for (const { project, test, scenario, metrics, profiled } of measured) {
        const key = `${project}\u0000${test}\u0000${scenario}`;
        const group = groups.get(key);

        if (group) {
            group.samples.push(metrics);
            group.profiled ||= profiled;
        } else {
            groups.set(key, { scenario, project, samples: [metrics], profiled });
        }
    }

    return [...groups.values()].map(group => ({
        ...group,
        median: aggregateSamples(group.samples),
    }));
};
