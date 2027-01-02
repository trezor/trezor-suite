import { useCallback } from 'react';

import {
    type WrappedNativeFlowPayload,
    type WrappedNativeFlowType,
    reportWrappedNativeFlow,
} from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';

export const useWrappedNativeFlowReport = (flowType: WrappedNativeFlowType) => {
    const { analytics } = useServices(injectNativeAnalytics);

    return useCallback(
        (payload: WrappedNativeFlowPayload) =>
            reportWrappedNativeFlow({ analytics, flowType, payload }),
        [analytics, flowType],
    );
};
