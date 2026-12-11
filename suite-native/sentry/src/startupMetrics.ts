import { captureStartupPerformanceReport } from './startupPerformance';

let jsBundleEvaluatedAtMs: number | undefined;
let hasReportedAppLoad = false;

export const markStartupJsBundleEvaluated = () => {
    if (jsBundleEvaluatedAtMs !== undefined) return;

    jsBundleEvaluatedAtMs = performance.now();
};

export const getAppUptimeMs = () =>
    jsBundleEvaluatedAtMs === undefined ? undefined : performance.now() - jsBundleEvaluatedAtMs;

export const reportStartupAppLoaded = () => {
    if (hasReportedAppLoad) return;

    const appLoadDurationMs = getAppUptimeMs();

    if (appLoadDurationMs === undefined) return;

    hasReportedAppLoad = true;
    // Sentry reads span times as Unix time, while performance.now() on React Native counts from
    // device boot.
    const endedAtMs = Date.now();

    captureStartupPerformanceReport({
        startedAtMs: endedAtMs - appLoadDurationMs,
        endedAtMs,
        measurements: {
            appLoad: appLoadDurationMs,
        },
    });
};
