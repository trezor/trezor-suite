import { useCallback } from 'react';

import { events } from '@suite-common/analytics';
import { type WrappedNativeFlowType } from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useEarnDeviceStatus } from './useEarnDeviceStatus';
import { useWrappedNativeFlowReport } from './useWrappedNativeFlowReport';
import { getWrappedNativeMaxInteractionElement } from '../../utils/earn/wrappedNativeAnalyticsUtils';

type UseWrappedNativeFlowAnalyticsParams = {
    flowType: WrappedNativeFlowType;
    networkSymbol: NetworkSymbol | undefined;
};

export const useWrappedNativeFlowAnalytics = ({
    flowType,
    networkSymbol,
}: UseWrappedNativeFlowAnalyticsParams) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const deviceStatus = useEarnDeviceStatus();
    const report = useWrappedNativeFlowReport(flowType);

    const reportSubmit = useCallback(() => {
        report({
            type: 'submit',
            action: 'continue',
            networkSymbol,
            deviceStatus,
        });
    }, [report, networkSymbol, deviceStatus]);

    const reportSimulation = useCallback(
        (action: 'continue' | 'cancel') => {
            report({ type: 'tx-simulation-modal', action, networkSymbol });
        },
        [report, networkSymbol],
    );

    const reportSent = useCallback(() => {
        report({ type: 'sent', action: 'continue', networkSymbol });
    }, [report, networkSymbol]);

    const reportError = useCallback(
        (errorMessage: 'submit-failed' | 'push-failed') => {
            report({ type: 'error', action: 'continue', networkSymbol, errorMessage });
        },
        [report, networkSymbol],
    );

    const reportMaxSelected = useCallback(() => {
        analytics.report({
            type: events.yieldInteractionEvent.name,
            payload: {
                element: getWrappedNativeMaxInteractionElement(flowType),
                networkSymbol,
            },
        });
    }, [analytics, flowType, networkSymbol]);

    return { reportSubmit, reportSimulation, reportSent, reportError, reportMaxSelected };
};
