import { type Span, type TransactionEvent } from '@sentry/core';
import * as Sentry from '@sentry/react-native';

import { getSentryPerformanceEnabledOnAppStart } from './performanceConsent';
import { sanitizePerformanceTransaction } from './sanitizePerformanceTransaction';

const discoveryPerformanceOutcomes = ['complete', 'failed', 'cancelled'] as const;

export type DiscoveryPerformanceOutcome = (typeof discoveryPerformanceOutcomes)[number];

const discoveryTransactionName = 'Mobile Discovery';
const discoveryTransactionOp = 'mobile.discovery';

const allowedDiscoveryMeasurementNames = new Set([
    'frames_frozen',
    'frames_slow',
    'frames_total',
    'stall_count',
    'stall_longest_time',
    'stall_total_time',
]);

const isDiscoveryPerformanceOutcome = (value: unknown): value is DiscoveryPerformanceOutcome =>
    discoveryPerformanceOutcomes.some(outcome => outcome === value);

// Keyed by device path so that ending discovery of one device does not end another device's run.
const activeSpans = new Map<string, Span>();

export const isDiscoveryPerformanceActive = () => activeSpans.size > 0;

export const startDiscoveryPerformanceTransaction = (devicePath: string) => {
    if (!getSentryPerformanceEnabledOnAppStart() || activeSpans.has(devicePath)) return;

    activeSpans.set(
        devicePath,
        Sentry.startInactiveSpan({
            forceTransaction: true,
            name: discoveryTransactionName,
            op: discoveryTransactionOp,
        }),
    );
};

export const finishDiscoveryPerformanceTransaction = (
    devicePath: string,
    outcome: DiscoveryPerformanceOutcome,
) => {
    const span = activeSpans.get(devicePath);
    if (!span) return;

    activeSpans.delete(devicePath);
    span.setAttribute('outcome', outcome);
    span.end();
};

export const sanitizeDiscoveryPerformanceTransaction = (
    event: TransactionEvent,
): TransactionEvent | null => {
    if (
        event.contexts?.trace?.op !== discoveryTransactionOp ||
        event.transaction !== discoveryTransactionName
    ) {
        return null;
    }

    const rawOutcome = event.contexts.trace.data?.outcome;
    const outcome = isDiscoveryPerformanceOutcome(rawOutcome) ? rawOutcome : undefined;

    return sanitizePerformanceTransaction(event, {
        tags: {
            discoveryPerformanceReport: true,
            ...(outcome ? { outcome } : {}),
        },
        allowedMeasurementNames: allowedDiscoveryMeasurementNames,
    });
};
