import { Page, TestInfo } from '@playwright/test';

import {
    PerfMetrics,
    buildJsonReport,
    compareScenario,
    endPerfInteraction,
    formatHumanReport,
    measurementKey,
    readPerfMetrics,
    resolveBudget,
    startPerfMeasurement,
    waitForPageIdle,
} from '@trezor/perf-e2e';

import { isLighthouseEnabled } from './lighthouseConfig';
import { budgetsFor, targetOf } from './platformBudgets';

/**
 * The ceiling on the wait for the page to settle, not the wait itself: the metrics are read as soon
 * as the page goes idle. It only has to be longer than the tail of an interaction that ends busy —
 * a page still working after this long has trailing work no reading of ours would ever catch.
 */
const MAX_SETTLE_MS = 400;

/** On a test whose `perf.measure` ran without measuring, one per call, so the reporter can say so. */
export const PERF_NOT_MEASURED_ANNOTATION = 'perf-not-measured';

/**
 * Measures a single interaction and reports it against the limits of its scenario. Going over a
 * limit never fails the test.
 *
 * Instrumentation is installed at app load when the test sets `measurePerf` (see `electronSetup`
 * and `webSetup`), so no reload is needed here. Where it is missing, or the build carries coverage
 * counters that would inflate every number, the interaction still runs and measurement is skipped.
 *
 * The limits are those of this scenario on the device model the test is running on: the same
 * interaction costs a different amount on each, so holding both models to one number would either
 * let the slower one regress unnoticed or report the faster one as over budget.
 */
export const measurePerformance = async (
    page: Page,
    testInfo: TestInfo,
    scenario: string,
    interaction: () => Promise<void>,
): Promise<PerfMetrics | null> => {
    const { installed, instrumentedForCoverage } = await page.evaluate(() => {
        const globals = window as unknown as { __trezorPerf__?: unknown; __coverage__?: unknown };

        return {
            installed: typeof globals.__trezorPerf__ !== 'undefined',
            instrumentedForCoverage: typeof globals.__coverage__ !== 'undefined',
        };
    });
    const skipReason = !installed
        ? 'instrumentation not installed'
        : instrumentedForCoverage &&
          'coverage-instrumented build, its counters inflate every metric';
    if (skipReason) {
        // eslint-disable-next-line no-console
        console.log(`[perf] ${skipReason} — skipping "${scenario}"`);
        // Missing instrumentation is a fault on any target; a coverage build is skipped on purpose.
        if (!installed) {
            testInfo.annotations.push({
                type: PERF_NOT_MEASURED_ANNOTATION,
                description: scenario,
            });
        }
        await interaction();

        return null;
    }

    await page.evaluate(startPerfMeasurement);
    await interaction();
    // The clock stops with the interaction; the settling below only lets trailing long tasks and
    // renders arrive, and must not be reported as time the interaction took.
    await page.evaluate(endPerfInteraction);
    await page.evaluate(waitForPageIdle, MAX_SETTLE_MS);
    const current = await page.evaluate(readPerfMetrics);

    const model = testInfo.project.name;
    const { baselines, limits } = budgetsFor(targetOf(testInfo.project.use));
    const comparison = compareScenario(
        scenario,
        current,
        resolveBudget(baselines, scenario, model),
        resolveBudget(limits, scenario, model),
    );
    const humanReport = formatHumanReport(comparison);

    await testInfo.attach(`perf-report-${scenario}.json`, {
        body: JSON.stringify(buildJsonReport(comparison), null, 2),
        contentType: 'application/json',
    });

    // eslint-disable-next-line no-console
    console.log(`\n[perf] ${measurementKey(scenario, model)}\n${humanReport}\n`);

    // Deliberately never thrown: going over a limit is reported, not turned into a test failure. A
    // performance number is not on its own a reason to block a merge, and the end-of-run report is
    // where a breach is meant to be noticed.
    if (comparison.overLimit) {
        console.warn(
            `[perf] "${measurementKey(scenario, model)}" went over its limit — see the report above. ` +
                (isLighthouseEnabled()
                    ? 'This run was recorded under Lighthouse tracing, which costs the app time the limits ' +
                      'were never set for: compare it against another profiled run before reading it as a ' +
                      'regression, and do not copy these numbers into performance/budgets.ts.'
                    : 'Raising the limit in performance/budgets.ts is a deliberate decision about what the ' +
                      'app may cost.'),
        );
    }

    return current;
};
