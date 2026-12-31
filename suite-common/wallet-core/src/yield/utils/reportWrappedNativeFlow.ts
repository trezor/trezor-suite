import { type AnalyticsDep, type EventInstance, events } from '@suite-common/analytics';

import { type WrappedNativeFlowType } from '../yieldTypes';

// Wrap and unwrap share one attribute schema, so one payload type serves both events.
export type WrappedNativeFlowPayload = EventInstance<typeof events.yieldWrapEvent>['payload'];

type ReportWrappedNativeFlowParams = AnalyticsDep & {
    flowType: WrappedNativeFlowType;
    payload: WrappedNativeFlowPayload;
};

export const reportWrappedNativeFlow = ({
    analytics,
    flowType,
    payload,
}: ReportWrappedNativeFlowParams) =>
    analytics.report({
        type: flowType === 'wrap' ? events.yieldWrapEvent.name : events.yieldUnwrapEvent.name,
        payload,
    });

type ReportWrappedNativeResolutionParams = AnalyticsDep & {
    flowType: WrappedNativeFlowType;
    networkSymbol: WrappedNativeFlowPayload['networkSymbol'];
    outcome: 'success' | 'error' | 'leftPending';
    startedAt: number | undefined;
};

/**
 * Reports how a broadcast transaction of a standalone wrap or unwrap ended. Every call sends one
 * event, so callers decide when a transaction is reported and make sure it is not reported twice.
 */
export const reportWrappedNativeResolution = ({
    analytics,
    flowType,
    networkSymbol,
    outcome,
    startedAt,
}: ReportWrappedNativeResolutionParams) =>
    reportWrappedNativeFlow({
        analytics,
        flowType,
        payload: {
            type: outcome,
            action: 'continue',
            networkSymbol,
            durationMs: startedAt === undefined ? undefined : Date.now() - startedAt,
            ...(outcome === 'error' && { errorMessage: 'on-chain-failure' }),
        },
    });
