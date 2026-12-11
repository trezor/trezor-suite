import { aggregateSamples, spreadOf } from './aggregate';
import type { SampledMeasurement } from './aggregate';
import type { FlowDocument } from './lighthouseFlow';
import { flowArtifactName } from './lighthouseFlow';
import type { PerfRunIdentity } from './publishRuns';
import type { PerfPlatform, PerfRun } from './store';
import type { PerfMetrics } from './types';

/** The history document web and desktop shards write, and its mapping into the store. */

export type PerfHistoryMeasurement = {
    scenario: string;
    /** The Playwright project, i.e. the device model the scenario was measured against. */
    variant: string;
    /** How many samples the median came from: a retry or a repeat is another sample. */
    runs: number;
    /** The median of `runSamples`. */
    metrics: Partial<PerfMetrics>;
    /**
     * Every attempt's own numbers, so a merge can take the median again over all of them. Absent
     * from a document a reporter older than this field wrote.
     */
    runSamples?: PerfMetrics[];
    /** Lighthouse was attached while at least one of the samples was measured. */
    profiled?: boolean;
};

export type PerfHistoryFile = {
    generatedAt: string;
    platform: PerfPlatform;
    measurements: PerfHistoryMeasurement[];
};

/** Our in-page instrumentation, on web and inside Electron alike; Lighthouse's are `lh:`. */
export const BROWSER_METRIC_PREFIX = 'browser';

/** The artifact every measurement of a shard drills into. */
const ARTIFACT_NAME = 'history';

const PLATFORMS: Record<string, PerfPlatform> = { web: 'web', desktop: 'desktop' };

/** Only `web` and `desktop` are measured here; anything else cannot be filed under a platform. */
export const resolvePlatform = (target: string | undefined): PerfPlatform | null =>
    (target && PLATFORMS[target]) || null;

export const toHistoryMeasurement = ({
    scenario,
    project,
    samples,
    median,
    profiled,
}: SampledMeasurement): PerfHistoryMeasurement => ({
    scenario,
    variant: project,
    runs: samples.length,
    metrics: median,
    runSamples: samples,
    ...(profiled ? { profiled: true } : {}),
});

export const buildHistoryFile = (
    platform: PerfPlatform,
    measurements: readonly PerfHistoryMeasurement[],
    generatedAt = new Date().toISOString(),
): PerfHistoryFile => ({ generatedAt, platform, measurements: [...measurements] });

const poolSamples = (
    a: PerfHistoryMeasurement,
    b: PerfHistoryMeasurement,
): PerfHistoryMeasurement => {
    // A reporter older than `runSamples` (a pull request not rebased yet) leaves nothing to pool, so
    // the side that has them wins whichever batch came first; between two without, the later.
    if (!a.runSamples || !b.runSamples) {
        return a.runSamples ? a : b;
    }

    const runSamples = [...a.runSamples, ...b.runSamples];

    return {
        scenario: b.scenario,
        variant: b.variant,
        runs: runSamples.length,
        metrics: aggregateSamples(runSamples),
        runSamples,
        ...(a.profiled || b.profiled ? { profiled: true } : {}),
    };
};

/**
 * Each Playwright process of a shard writes its own document, one per orchestrated batch. A test's
 * repeats and retries can land in different batches, so a measurement found twice is pooled.
 */
export const mergeHistories = (files: readonly PerfHistoryFile[]): PerfHistoryFile | null => {
    const [first] = files;

    if (!first) {
        return null;
    }

    const byMeasurement = new Map<string, PerfHistoryMeasurement>();

    for (const file of files) {
        for (const measurement of file.measurements) {
            const key = `${measurement.scenario}\u0000${measurement.variant}`;
            const existing = byMeasurement.get(key);

            byMeasurement.set(key, existing ? poolSamples(existing, measurement) : measurement);
        }
    }

    return {
        generatedAt:
            files
                .map(file => file.generatedAt)
                .toSorted()
                .at(-1) ?? first.generatedAt,
        platform: first.platform,
        measurements: [...byMeasurement.values()],
    };
};

const measurementKey = (scenario: string, variant: string | undefined) =>
    `${scenario}\u0000${variant ?? ''}`;

/** A timespan is named after its scenario, so it joins the measurement on (scenario, model). */
type IndexedStep = {
    scenario: string;
    variant: string;
    artifact: string;
    metrics: Record<string, number | null>;
};

const indexFlowSteps = (flows: readonly FlowDocument[]) => {
    const steps = new Map<string, IndexedStep>();

    for (const flow of [...flows].toSorted((a, b) => a.retry - b.retry)) {
        for (const step of flow.steps) {
            steps.set(measurementKey(step.scenario, flow.model), {
                scenario: step.scenario,
                variant: flow.model,
                artifact: flowArtifactName(flow),
                metrics: step.metrics,
            });
        }
    }

    return steps;
};

/**
 * `null` for a shard that measured nothing. A measurement with a matching timespan also carries its
 * `lh:` numbers and links the flow result; a timespan without a measurement (every web scenario
 * today) becomes a row of its own.
 */
export const historyToPerfRun = (
    shard: string,
    history: PerfHistoryFile,
    identity: PerfRunIdentity,
    flows: readonly FlowDocument[] = [],
): PerfRun | null => {
    if (history.measurements.length === 0 && flows.length === 0) {
        return null;
    }

    const flowSteps = indexFlowSteps(flows);
    const claimed = new Set<string>();

    const measured = history.measurements.map(measurement => {
        const key = measurementKey(measurement.scenario, measurement.variant);
        const flowStep = flowSteps.get(key);
        const spreadEntries = Object.entries(spreadOf(measurement.runSamples ?? []));

        claimed.add(key);

        return {
            scenario: measurement.scenario,
            variant: measurement.variant,
            samples: measurement.runs,
            // The flow covers a reporter that predates the flag; a run whose attach failed has neither.
            ...(measurement.profiled || flowStep ? { profiled: true } : {}),
            metrics: {
                ...Object.fromEntries(
                    Object.entries(measurement.metrics).map(([metric, value]) => [
                        `${BROWSER_METRIC_PREFIX}:${metric}`,
                        value ?? null,
                    ]),
                ),
                ...(flowStep?.metrics ?? {}),
            },
            ...(spreadEntries.length > 0
                ? {
                      spread: Object.fromEntries(
                          spreadEntries.map(([metric, value]) => [
                              `${BROWSER_METRIC_PREFIX}:${metric}`,
                              value,
                          ]),
                      ),
                  }
                : {}),
            artifact: flowStep?.artifact ?? ARTIFACT_NAME,
        };
    });

    const profiledOnly = [...flowSteps.entries()]
        .filter(([key]) => !claimed.has(key))
        .map(([, step]) => ({
            scenario: step.scenario,
            variant: step.variant,
            // One flow is one recording of the scenario; there is no median over retries here.
            samples: 1,
            profiled: true,
            metrics: step.metrics,
            artifact: step.artifact,
        }));

    return {
        context: {
            ...identity,
            platform: history.platform,
            shard,
            generatedAt: history.generatedAt,
        },
        artifacts: [
            ...(history.measurements.length > 0
                ? [
                      {
                          kind: 'browser-report' as const,
                          name: ARTIFACT_NAME,
                          body: `${JSON.stringify(history, null, 2)}\n`,
                      },
                  ]
                : []),
            ...flows.map(flow => ({
                kind: 'flow-result' as const,
                name: flowArtifactName(flow),
                body: `${JSON.stringify(flow.flow)}\n`,
            })),
        ],
        measurements: [...measured, ...profiledOnly],
    };
};
