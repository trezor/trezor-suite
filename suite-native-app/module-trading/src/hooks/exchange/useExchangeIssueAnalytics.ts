import { useEffect } from 'react';

import { type ExchangeIssue, getTradingExchangeIssue } from '@suite-common/trading';
import { useExchangeIssueAnalyticReportCallback } from '@suite-native/trading-analytics';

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
    const reportToAnalytics = useExchangeIssueAnalyticReportCallback();
    const issueForAnalytics = getTradingExchangeIssue(issue);

    useEffect(() => {
        if (isSimulationLoading || !issueForAnalytics) {
            return;
        }

        reportToAnalytics(issueForAnalytics, isSimulation);
    }, [isSimulation, isSimulationLoading, issueForAnalytics, reportToAnalytics]);
};
