import { events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type GeolocationRootState, geolocationReducer } from '@suite-common/geolocation';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { tradingQuotesReceived } from '@suite-common/trading';

import { tradingMiddleware } from './tradingMiddleware';

it('reports received quotes', () => {
    const report = jest.fn();
    const { store } = createTestCompositionRoot<void, GeolocationRootState>({
        middleware: [
            tradingMiddleware(() => ({ services: { analytics: mockDesktopAnalytics(report) } })),
        ],
        reducer: { geolocation: geolocationReducer },
    }).services;

    store.dispatch(tradingQuotesReceived({ type: 'buy', count: 2, input: 'base-currency' }));

    expect(report).toHaveBeenCalledWith({
        type: events.tradeReceivedQuotesEvent.name,
        payload: { type: 'buy', count: 2, input: 'base-currency' },
    });
});
