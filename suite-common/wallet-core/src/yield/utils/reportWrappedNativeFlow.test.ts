import { type AnalyticsSharedEvents, events } from '@suite-common/analytics';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';

import { reportWrappedNativeResolution } from './reportWrappedNativeFlow';

const NOW = 1_700_000_000_000;
const DURATION_MS = 5_000;

describe('reportWrappedNativeResolution', () => {
    const report = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(Date, 'now').mockReturnValue(NOW);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each([
        ['wrap', 'success', events.yieldWrapEvent, {}],
        ['wrap', 'error', events.yieldWrapEvent, { errorMessage: 'on-chain-failure' }],
        ['unwrap', 'success', events.yieldUnwrapEvent, {}],
        ['unwrap', 'leftPending', events.yieldUnwrapEvent, {}],
    ] as const)('reports %s with %s', (flowType, outcome, event, extraPayload) => {
        reportWrappedNativeResolution({
            analytics: mockAnalytics<AnalyticsSharedEvents>(report),
            flowType,
            networkSymbol: 'eth',
            outcome,
            startedAt: NOW - DURATION_MS,
        });

        expect(report.mock.calls).toStrictEqual([
            [
                {
                    type: event.name,
                    payload: {
                        type: outcome,
                        action: 'continue',
                        networkSymbol: 'eth',
                        durationMs: DURATION_MS,
                        ...extraPayload,
                    },
                },
            ],
        ]);
    });
});
