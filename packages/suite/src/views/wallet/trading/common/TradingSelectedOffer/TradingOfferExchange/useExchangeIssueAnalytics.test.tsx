import '@suite-common/test-utils/globalOverrides';

import { type DesktopAnalyticsDep, events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type ExchangeIssue } from '@suite-common/trading';

import { renderHookWithProviders } from '#src/support/test-utils/hooksHelper';

import { useExchangeIssueAnalytics } from './useExchangeIssueAnalytics';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../mocks/mockInitialAppState';

const HIGH_RISK_ISSUE: ExchangeIssue = {
    type: 'high-risk',
    severity: 'critical',
    validation: { riskLevel: 'Malicious', features: [] },
};

const PRICE_IMPACT_ISSUE: ExchangeIssue = {
    type: 'price-impact',
    severity: 'warning',
    deviation: 0.12,
};

type IssueAnalyticsProps = {
    issue: ExchangeIssue | null;
    isSimulationLoading: boolean;
    isSimulation: boolean;
};

const renderIssueAnalytics = (initialProps: IssueAnalyticsProps) => {
    const report = jest.fn();
    const { services } = createTestCompositionRoot<
        { services: DesktopAnalyticsDep },
        MockSuiteState
    >({
        preloadedState: mockInitialAppState satisfies MockSuiteState,
        services: () => ({ analytics: mockDesktopAnalytics(report) }),
    });

    const { rerender } = renderHookWithProviders(
        services,
        (props: IssueAnalyticsProps) => useExchangeIssueAnalytics(props),
        { initialProps },
    );

    return { report, rerender };
};

describe('useExchangeIssueAnalytics', () => {
    it('reports the issue once, no matter how often the card re-renders', () => {
        const { report, rerender } = renderIssueAnalytics({
            issue: HIGH_RISK_ISSUE,
            isSimulationLoading: false,
            isSimulation: true,
        });

        rerender({ issue: HIGH_RISK_ISSUE, isSimulationLoading: false, isSimulation: true });

        expect(report).toHaveBeenCalledTimes(1);
        expect(report).toHaveBeenCalledWith({
            type: events.tradingExchangeIssueEvent.name,
            payload: {
                issue: 'high-risk',
                isSimulation: true,
            },
        });
    });

    it('waits for the simulation instead of reporting the quote-derived issue first', () => {
        const { report, rerender } = renderIssueAnalytics({
            issue: PRICE_IMPACT_ISSUE,
            isSimulationLoading: true,
            isSimulation: false,
        });

        expect(report).not.toHaveBeenCalled();

        rerender({ issue: HIGH_RISK_ISSUE, isSimulationLoading: false, isSimulation: true });

        expect(report).toHaveBeenCalledTimes(1);
        expect(report).toHaveBeenCalledWith({
            type: events.tradingExchangeIssueEvent.name,
            payload: {
                issue: 'high-risk',
                isSimulation: true,
            },
        });
    });

    it('reports nothing without an issue', () => {
        const { report } = renderIssueAnalytics({
            issue: null,
            isSimulationLoading: false,
            isSimulation: true,
        });

        expect(report).not.toHaveBeenCalled();
    });
});
