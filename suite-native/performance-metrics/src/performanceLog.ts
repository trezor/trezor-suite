import { isDetoxTestBuild } from '@suite-native/config';

import { PERFORMANCE_LOG_PREFIX } from './constants';
import { type PerformanceSample } from './types';

// Picked field by field so nothing else on the object reaches the device log; `satisfies` makes a
// field added to PerformanceSample fail to compile until it is picked here.
export const formatPerformanceLogLine = ({
    screen,
    ttffMs,
    ttiMs,
    fidMs,
    score,
    timestamp,
}: PerformanceSample) =>
    `${PERFORMANCE_LOG_PREFIX} ${JSON.stringify({
        screen,
        ttffMs,
        ttiMs,
        fidMs,
        score,
        timestamp,
    } satisfies Record<keyof PerformanceSample, unknown>)}`;

export const logPerformanceSample = (sample: PerformanceSample) => {
    if (!isDetoxTestBuild()) return;

    // The device log is the only app-to-test channel Detox gives us, so the sample is written as
    // a single parsable line instead of being reported through a logger.
    // eslint-disable-next-line no-console
    console.log(formatPerformanceLogLine(sample));
};
