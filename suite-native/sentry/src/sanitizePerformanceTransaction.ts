import { type TransactionEvent } from '@sentry/core';

import { getMemoryMeasurements } from './memoryMetrics';

type SanitizePerformanceTransactionOptions = {
    tags: NonNullable<TransactionEvent['tags']>;
    allowedMeasurementNames: ReadonlySet<string>;
};

export const sanitizePerformanceTransaction = (
    event: TransactionEvent,
    { tags, allowedMeasurementNames }: SanitizePerformanceTransactionOptions,
): TransactionEvent => {
    delete event.breadcrumbs;
    delete event.extra;
    delete event.request;
    delete event.spans;
    delete event.user;

    event.tags = tags;
    event.contexts = {
        app: event.contexts?.app,
        device: event.contexts?.device,
        os: event.contexts?.os,
        trace: event.contexts?.trace && {
            ...event.contexts.trace,
            data: {},
        },
    };
    event.measurements = {
        ...Object.fromEntries(
            Object.entries(event.measurements ?? {}).filter(([name]) =>
                allowedMeasurementNames.has(name),
            ),
        ),
        ...getMemoryMeasurements(),
    };

    return event;
};
