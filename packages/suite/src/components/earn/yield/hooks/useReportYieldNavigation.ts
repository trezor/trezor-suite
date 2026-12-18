import { useCallback } from 'react';

import { injectDesktopAnalytics } from '@suite/analytics';
import { type EventInstance, events } from '@suite-common/analytics';
import { useServices } from '@trezor/dependency-injection';

export type YieldNavigationPayload = EventInstance<typeof events.yieldNavigateEvent>['payload'];

export const useReportYieldNavigation = () => {
    const { analytics } = useServices(injectDesktopAnalytics);

    return useCallback(
        (payload: YieldNavigationPayload) =>
            analytics.report({
                type: events.yieldNavigateEvent.name,
                payload: {
                    action: payload.action,
                    from: payload.from,
                    to: payload.to,
                    ...('networkSymbol' in payload && { networkSymbol: payload.networkSymbol }),
                    ...('vaultId' in payload && { vaultId: payload.vaultId }),
                },
            }),
        [analytics],
    );
};
