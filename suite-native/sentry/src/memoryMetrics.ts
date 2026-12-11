import { type Measurements } from '@sentry/core';

import { getAppUptimeMs } from './startupMetrics';

type ReactNativePerformance = typeof performance & {
    memory?: {
        usedJSHeapSize?: number | null;
        totalJSHeapSize?: number | null;
    };
};

export const getMemoryMeasurements = (): Measurements => {
    // React Native's `performance.memory` (the Hermes heap) is missing from the Node `Performance`
    // type this package compiles against.
    const { memory } = performance as ReactNativePerformance;
    const usedJsHeapBytes = memory?.usedJSHeapSize;
    const totalJsHeapBytes = memory?.totalJSHeapSize;
    const appUptimeMs = getAppUptimeMs();

    return {
        ...(typeof usedJsHeapBytes === 'number' && {
            js_heap_used: { value: usedJsHeapBytes, unit: 'byte' },
        }),
        ...(typeof totalJsHeapBytes === 'number' && {
            js_heap_total: { value: totalJsHeapBytes, unit: 'byte' },
        }),
        ...(appUptimeMs !== undefined && {
            app_uptime: { value: appUptimeMs, unit: 'millisecond' },
        }),
    };
};
