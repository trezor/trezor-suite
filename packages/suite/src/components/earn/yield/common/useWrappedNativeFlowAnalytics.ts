import { useCallback, useEffect, useRef } from 'react';

import { injectDesktopAnalytics } from '@suite/analytics';
import { type EventInstance, events } from '@suite-common/analytics';
import { type DeviceKey } from '@suite-common/suite-types';
import { type EvmPendingTxStatus, type WrappedNativeFlowType } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { useCurrentRef } from '@trezor/react-utils';

import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';

// Wrap and unwrap share one attribute schema, so one payload type serves both events.
type WrappedNativeFlowPayload = EventInstance<typeof events.yieldWrapEvent>['payload'];

type UseWrappedNativeFlowAnalyticsParams = {
    flowType: WrappedNativeFlowType;
    status: EvmPendingTxStatus | null;
    txid: string | null;
    networkSymbol: string;
    deviceKey: DeviceKey | undefined;
};

/**
 * Fires the `yield/wrap` / `yield/unwrap` events for the standalone wrap/unwrap flows: `submit` via
 * the returned `reportSubmit`, `success` / `error` on-chain, `leftPending` if the user leaves first.
 * `reportMaxClick` fires the max-button `yield/interaction` event.
 */
export const useWrappedNativeFlowAnalytics = ({
    flowType,
    status,
    txid,
    networkSymbol,
    deviceKey,
}: UseWrappedNativeFlowAnalyticsParams) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const deviceStatus = useEarnDeviceStatus(deviceKey);
    const hasReportedResolutionRef = useRef(false);
    const startRef = useRef<{ txid: string; startedAt: number } | null>(null);

    const report = useCallback(
        (payload: WrappedNativeFlowPayload) => {
            if (flowType === 'wrap') {
                analytics.report({ type: events.yieldWrapEvent.name, payload });
            } else {
                analytics.report({ type: events.yieldUnwrapEvent.name, payload });
            }
        },
        [analytics, flowType],
    );

    const reportSubmit = useCallback(() => {
        report({ type: 'submit', action: 'continue', networkSymbol, deviceStatus });
    }, [report, networkSymbol, deviceStatus]);

    // No `vaultId` — that is what separates these from the in-flow deposit-max / withdraw-max.
    const reportMaxClick = useCallback(() => {
        analytics.report({
            type: events.yieldInteractionEvent.name,
            payload: {
                element: flowType === 'wrap' ? 'wrap-max' : 'unwrap-max',
                networkSymbol,
            },
        });
    }, [analytics, flowType, networkSymbol]);

    // Timed in an effect rather than during render so the hook stays pure.
    useEffect(() => {
        if (txid && startRef.current?.txid !== txid) {
            startRef.current = { txid, startedAt: Date.now() };
            hasReportedResolutionRef.current = false;
        }
    }, [txid]);

    useEffect(() => {
        if (
            !txid ||
            hasReportedResolutionRef.current ||
            (status !== 'confirmed' && status !== 'failed')
        ) {
            return;
        }

        hasReportedResolutionRef.current = true;
        const durationMs = startRef.current ? Date.now() - startRef.current.startedAt : undefined;

        report(
            status === 'confirmed'
                ? { type: 'success', action: 'continue', networkSymbol, durationMs }
                : {
                      type: 'error',
                      action: 'continue',
                      networkSymbol,
                      errorMessage: 'on-chain-failure',
                      durationMs,
                  },
        );
    }, [status, networkSymbol, report, txid]);

    const latestRef = useCurrentRef({ status, networkSymbol, txid });

    useEffect(
        () => () => {
            const snapshot = latestRef.current;
            if (
                !snapshot.txid ||
                hasReportedResolutionRef.current ||
                snapshot.status !== 'pending'
            ) {
                return;
            }

            report({
                type: 'leftPending',
                action: 'continue',
                networkSymbol: snapshot.networkSymbol,
                durationMs: startRef.current ? Date.now() - startRef.current.startedAt : undefined,
            });
        },
        [report, latestRef],
    );

    return { reportSubmit, reportMaxClick };
};
