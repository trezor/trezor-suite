import type { FlowDocument } from './lighthouseFlow';
import { flowArtifactName } from './lighthouseFlow';
import type { PerfRunIdentity } from './publishRuns';
import type { PerfPlatform, PerfRun } from './store';
import type { PerfMetrics } from './types';
import type { UnmeasuredShard } from './unmeasured';

/** The history document web and desktop shards write, and its mapping into the store. */

export type PerfHistoryMeasurement = {
    scenario: string;
    /** The Playwright project, i.e. the device model the scenario was measured against. */
    variant: string;
    /** How many samples the median came from — a retry is another sample of the same measurement. */
    runs: number;
    metrics: Partial<PerfMetrics>;
    /** Lighthouse was attached while at least one of the samples was measured. */
    profiled?: boolean;
    /**
     * A profiled sample came from a passing attempt, so a Lighthouse flow should exist: a failed
     * test's timespans are not written.
     */
    flowExpected?: boolean;
};

export type PerfHistoryFile = {
    generatedAt: string;
    platform: PerfPlatform;
    measurements: PerfHistoryMeasurement[];
    /**
     * `perf.measure` calls that ran but could not measure. The document is written for them even
     * with no measurement, so the publish job can tell this shard from one that ran no `@perf` test.
     */
    unmeasured?: number;
};

/** Our in-page instrumentation, on web and inside Electron alike; Lighthouse's are `lh:`. */
export const BROWSER_METRIC_PREFIX = 'browser';

/** The artifact every measurement of a shard drills into. */
const ARTIFACT_NAME = 'history';

const PLATFORMS: Record<string, PerfPlatform> = { web: 'web', desktop: 'desktop' };

/** Only `web` and `desktop` are measured here; anything else cannot be filed under a platform. */
export const resolvePlatform = (target: string | undefined): PerfPlatform | null =>
    (target && PLATFORMS[target]) || null;

export const buildHistoryFile = (
    platform: PerfPlatform,
    measurements: readonly PerfHistoryMeasurement[],
    generatedAt = new Date().toISOString(),
): PerfHistoryFile => ({ generatedAt, platform, measurements: [...measurements] });

/** Each Playwright process of a shard writes its own document; a later measurement wins. */
export const mergeHistories = (files: readonly PerfHistoryFile[]): PerfHistoryFile | null => {
    const [first] = files;

    if (!first) {
        return null;
    }

    const byMeasurement = new Map<string, PerfHistoryMeasurement>();

    for (const file of files) {
        for (const measurement of file.measurements) {
            byMeasurement.set(`${measurement.scenario}\u0000${measurement.variant}`, measurement);
        }
    }

    const unmeasured = files.reduce((total, file) => total + (file.unmeasured ?? 0), 0);

    return {
        generatedAt:
            files
                .map(file => file.generatedAt)
                .toSorted()
                .at(-1) ?? first.generatedAt,
        platform: first.platform,
        measurements: [...byMeasurement.values()],
        ...(unmeasured > 0 ? { unmeasured } : {}),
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

/** Measurements that should have a Lighthouse flow and have none, as `scenario [variant]`. */
export const findMissingFlows = (
    history: PerfHistoryFile,
    flows: readonly FlowDocument[],
): string[] => {
    const steps = indexFlowSteps(flows);

    return history.measurements
        .filter(
            measurement =>
                measurement.flowExpected &&
                !steps.has(measurementKey(measurement.scenario, measurement.variant)),
        )
        .map(measurement => `${measurement.scenario} [${measurement.variant}]`);
};

/** One shard's documents, as the web and desktop publish job reads them. */
export type ShardHistory = { shard: string; history: PerfHistoryFile; flows: FlowDocument[] };

/** Shards whose `perf.measure` calls ran without measuring, or whose expected flows are missing. */
export const findUnmeasuredHistories = (shards: readonly ShardHistory[]): UnmeasuredShard[] =>
    shards.flatMap(({ shard, history, flows }) => [
        ...(history.unmeasured
            ? [
                  {
                      shard,
                      detail: `${history.unmeasured} perf.measure call(s) ran without the instrumentation installed`,
                  },
              ]
            : []),
        ...findMissingFlows(history, flows).map(measurement => ({
            shard,
            detail: `${measurement} was profiled in a passing test but left no Lighthouse flow document`,
        })),
    ]);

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
