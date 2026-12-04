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
 * Reduce N samples of a measurement into a single set of per-metric medians, so that a retried or
 * repeated test is judged on its median rather than on its worst attempt.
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
 * slow model with a fast one and hide a breach in the middle. Keyed like `measurementKey`, the
 * budgets and the stored rows, so one scenario name is one measurement wherever it is read.
 */
export const groupSamples = (measured: readonly MeasuredSample[]): SampledMeasurement[] => {
    const groups = new Map<string, Omit<SampledMeasurement, 'median'>>();

    for (const { project, scenario, metrics, profiled } of measured) {
        const key = `${project}\u0000${scenario}`;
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
