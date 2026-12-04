import * as fs from 'fs';

import type { PerfMetrics } from './types';

/**
 * Publishing and profiling never fail a run, so a run that measured nothing would otherwise look
 * exactly like one that had nothing to measure. These say so, as a warning on the run and a line in
 * its job summary.
 */

/** A shard that was expected to measure, and what it is missing. */
export type UnmeasuredShard = { shard: string; detail: string };

const IMPLAUSIBLE_INTERACTION_MS = 2000;

/**
 * A multi-second interaction without a single long task, in a scenario whose baseline has long tasks,
 * is more likely a missed reading than a fast one. A scenario that mostly waits on the device or a
 * backend can be idle that long, so without such a baseline nothing is claimed.
 */
export const looksUnmeasured = (
    metrics: Partial<PerfMetrics>,
    baseline: Partial<PerfMetrics> | undefined,
): boolean =>
    (baseline?.longTaskCount ?? 0) > 0 &&
    metrics.longTaskCount === 0 &&
    (metrics.interactionDurationMs ?? 0) > IMPLAUSIBLE_INTERACTION_MS;

export const formatUnmeasuredWarning = ({ shard, detail }: UnmeasuredShard): string =>
    `::warning title=Performance not measured::Shard ${shard}: ${detail}. Does not fail the run.`;

type ReportUnmeasuredOptions = {
    log?: (message: string) => void;
    summaryPath?: string;
};

export const reportUnmeasured = (
    shards: readonly UnmeasuredShard[],
    {
        // eslint-disable-next-line no-console
        log = console.log,
        summaryPath = process.env.GITHUB_STEP_SUMMARY,
    }: ReportUnmeasuredOptions = {},
): void => {
    if (shards.length === 0) {
        return;
    }

    for (const shard of shards) {
        log(formatUnmeasuredWarning(shard));
    }

    if (summaryPath) {
        fs.appendFileSync(
            summaryPath,
            [
                '### Performance not measured',
                '',
                ...shards.map(({ shard, detail }) => `- Shard \`${shard}\`: ${detail}.`),
                '',
                '',
            ].join('\n'),
        );
    }
};
