import { type TransactionEvent } from '@sentry/core';
import * as Sentry from '@sentry/react-native';

import { isDiscoveryPerformanceActive } from './discoveryPerformance';
import { sanitizePerformanceTransaction } from './sanitizePerformanceTransaction';

const allowedNavigationMeasurementNames = new Set([
    'frames_frozen',
    'frames_slow',
    'frames_total',
    'stall_count',
    'stall_longest_time',
    'stall_total_time',
    'time_to_initial_display',
]);

type NavigationPerformanceIntegration = ReturnType<typeof Sentry.reactNavigationIntegration>;

let navigationPerformanceIntegration: NavigationPerformanceIntegration | undefined;

export const createNavigationPerformanceIntegration = (): NavigationPerformanceIntegration => {
    navigationPerformanceIntegration = Sentry.reactNavigationIntegration({
        enableTimeToInitialDisplay: true,
        ignoreEmptyBackNavigationTransactions: true,
        useDispatchedActionData: true,
    });

    return navigationPerformanceIntegration;
};

export const registerSentryNavigationContainer = (navigationContainerRef: unknown) => {
    navigationPerformanceIntegration?.registerNavigationContainer(navigationContainerRef);
};

export const sanitizeNavigationPerformanceTransaction = (
    event: TransactionEvent,
): TransactionEvent | null => {
    if (event.contexts?.trace?.op !== 'navigation') return null;

    return sanitizePerformanceTransaction(event, {
        tags: {
            navigationPerformanceReport: true,
            isDuringDiscovery: isDiscoveryPerformanceActive(),
        },
        allowedMeasurementNames: allowedNavigationMeasurementNames,
    });
};
