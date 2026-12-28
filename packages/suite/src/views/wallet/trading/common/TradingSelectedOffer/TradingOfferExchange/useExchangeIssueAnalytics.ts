import { useEffect } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type ExchangeIssue, getTradingExchangeIssue } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';

type UseExchangeIssueAnalyticsParams = {
    issue: ExchangeIssue | null;
    isSimulationLoading: boolean;
    isSimulation: boolean;
};

export const useExchangeIssueAnalytics = ({
    issue,
    isSimulationLoading,
    isSimulation,
}: UseExchangeIssueAnalyticsParams) => {
    const { analytics } = useServices(injectDesktopAnalytics);
    const issueForAnalytics = getTradingExchangeIssue(issue);

    useEffect(() => {
        if (isSimulationLoading || !issueForAnalytics) {
            return;
        }

        analytics.report({
            type: events.tradingExchangeIssueEvent.name,
            payload: {
                issue: issueForAnalytics,
                isSimulation,
            },
        });
    }, [analytics, isSimulation, isSimulationLoading, issueForAnalytics]);
};
