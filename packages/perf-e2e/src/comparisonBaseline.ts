import { toBrowserBaselines } from './browserHistory';
import type { PerfPlatform } from './store';
import { fetchBaselineDocument } from './storeReader';
import type { Baselines } from './types';

/** What a run's numbers are read against, and where that came from, for the report to name. */
export type ComparisonBaselines = {
    baselines: Baselines;
    /** `develop` when the sealed baseline was read, otherwise the committed file's name. */
    source: string;
    /** The measurements the read baseline holds: any other one still compares against the committed file. */
    servedLabels: ReadonlySet<string>;
};

export const COMMITTED_BASELINE_SOURCE = 'budgets.ts';

/** `wallet-discovery [T3W1]` falls back to the scenario-wide `wallet-discovery` entry. */
const scenarioOf = (label: string) => label.replace(/ \[[^\]]*\]$/, '');

/**
 * Each served row over the committed entry it would otherwise fall back to, metric by metric. A
 * metric the served row lacks or holds as null keeps its committed number.
 */
const overlay = (committed: Baselines, served: Baselines): Baselines => ({
    ...committed,
    ...Object.fromEntries(
        Object.entries(served).map(([label, metrics]) => [
            label,
            {
                ...(committed[label] ?? committed[scenarioOf(label)]),
                ...Object.fromEntries(
                    Object.entries(metrics ?? {}).filter(([, value]) => value !== null),
                ),
            },
        ]),
    ),
});

const fromCommitted = (committed: Baselines): ComparisonBaselines => ({
    baselines: committed,
    source: COMMITTED_BASELINE_SOURCE,
    servedLabels: new Set(),
});

type LoadComparisonBaselinesParams = {
    /** Unset outside CI, where a run compares against what is committed. */
    platform: PerfPlatform | null;
    committed: Baselines;
    branch?: string;
    fetchImpl?: Parameters<typeof fetchBaselineDocument>[2];
};

/**
 * The base branch's sealed baseline, metric by metric over the committed numbers: it is what CI
 * last measured there, untraced, the way a pull request measures. Never throws; anything short of a
 * readable document leaves the committed numbers in place.
 */
export const loadComparisonBaselines = async ({
    platform,
    committed,
    branch = 'develop',
    fetchImpl,
}: LoadComparisonBaselinesParams): Promise<ComparisonBaselines> => {
    if (!platform) {
        return fromCommitted(committed);
    }

    const outcome = await fetchBaselineDocument(platform, branch, fetchImpl);

    // A baseline sealed before only untraced runs counted may hold traced numbers.
    if (outcome.status !== 'loaded' || outcome.document.untraced !== true) {
        return fromCommitted(committed);
    }

    try {
        const served = toBrowserBaselines(outcome.document);

        return {
            baselines: overlay(committed, served),
            source: branch,
            // A row with no in-page number left (`lh:` only, or all null) still compares against
            // the committed file, so it must not be labelled as read against the branch.
            servedLabels: new Set(
                Object.entries(served)
                    .filter(([, metrics]) => Object.values(metrics).some(value => value !== null))
                    .map(([label]) => label),
            ),
        };
    } catch {
        // The loaded check passes `"measurements": null` and null label entries; the reporter's
        // onEnd has no catch, so a throw here would lose the whole report.
        return fromCommitted(committed);
    }
};
