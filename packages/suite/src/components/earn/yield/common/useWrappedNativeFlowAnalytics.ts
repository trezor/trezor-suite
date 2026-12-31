import { useCallback, useEffect, useRef } from 'react';

import { injectDesktopAnalytics } from '@suite/analytics';
import { events } from '@suite-common/analytics';
import {
    type EvmPendingTxStatus,
    type WrappedNativeFlowType,
    reportWrappedNativeFlow,
    reportWrappedNativeResolution,
} from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { useCurrentRef } from '@trezor/react-utils';

import { useEarnDeviceStatus } from '#src/hooks/earn/useEarnDeviceStatus';

type UseWrappedNativeFlowAnalyticsParams = {
    flowType: WrappedNativeFlowType;
    status: EvmPendingTxStatus | null;
    txid: string | null;
    networkSymbol: string;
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
}: UseWrappedNativeFlowAnalyticsParams) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const deviceStatus = useEarnDeviceStatus();
    const hasReportedResolutionRef = useRef(false);
    const startRef = useRef<{ txid: string; startedAt: number } | null>(null);

    const reportSubmit = useCallback(() => {
        reportWrappedNativeFlow({
            analytics,
            flowType,
            payload: { type: 'submit', action: 'continue', networkSymbol, deviceStatus },
        });
    }, [analytics, flowType, networkSymbol, deviceStatus]);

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
        reportWrappedNativeResolution({
            analytics,
            flowType,
            networkSymbol,
            outcome: status === 'confirmed' ? 'success' : 'error',
            startedAt: startRef.current?.startedAt,
        });
    }, [analytics, flowType, status, networkSymbol, txid]);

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

            reportWrappedNativeResolution({
                analytics,
                flowType,
                networkSymbol: snapshot.networkSymbol,
                outcome: 'leftPending',
                startedAt: startRef.current?.startedAt,
            });
        },
        [analytics, flowType, latestRef],
    );

    return { reportSubmit, reportMaxClick };
};
