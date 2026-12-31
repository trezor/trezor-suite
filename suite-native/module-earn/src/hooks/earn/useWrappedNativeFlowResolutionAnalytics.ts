import { useEffect, useRef } from 'react';

import {
    type EvmPendingTxStatus,
    type WrappedNativeFlowType,
    reportWrappedNativeResolution,
} from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { useCurrentRef } from '@trezor/react-utils';

type UseWrappedNativeFlowResolutionAnalyticsParams = {
    flowType: WrappedNativeFlowType;
    networkSymbol: NetworkSymbol | undefined;
    status: EvmPendingTxStatus | null;
    txid: string | null;
    submittedAt?: number;
};

export const useWrappedNativeFlowResolutionAnalytics = ({
    flowType,
    networkSymbol,
    status,
    txid,
    submittedAt,
}: UseWrappedNativeFlowResolutionAnalyticsParams) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const hasReportedResolutionRef = useRef(false);
    const startRef = useRef<{ txid: string; startedAt: number } | null>(null);

    useEffect(() => {
        if (txid && startRef.current?.txid !== txid) {
            startRef.current = { txid, startedAt: submittedAt ?? Date.now() };
            hasReportedResolutionRef.current = false;
        }
    }, [submittedAt, txid]);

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
    }, [analytics, flowType, networkSymbol, status, txid]);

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
};
