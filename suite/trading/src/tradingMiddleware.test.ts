import { events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type TorRootState, TorStatus, torActions, torReducer } from '@suite/tor';
import { type GeolocationRootState, geolocationReducer } from '@suite-common/geolocation';
import { createQueryClient, tradingQueryKeys } from '@suite-common/react-query';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { tradingQuotesReceived } from '@suite-common/trading';

import { tradingMiddleware } from './tradingMiddleware';

const buyCatalogQueryKey = tradingQueryKeys.catalog('buy');

const createStore = (torStatus = TorStatus.Disabled) => {
    const report = jest.fn();
    const queryClient = createQueryClient({ shouldRefetchOnEvents: false });
    const { store } = createTestCompositionRoot<void, GeolocationRootState & TorRootState>({
        middleware: [
            tradingMiddleware(() => ({
                services: { analytics: mockDesktopAnalytics(report), queryClient },
            })),
        ],
        reducer: { geolocation: geolocationReducer, tor: torReducer },
        preloadedState: { tor: { torStatus, torBootstrap: null } },
    }).services;
    queryClient.setQueryData(buyCatalogQueryKey, { country: 'CZ' });

    return { store, report, queryClient };
};

it('reports received quotes', () => {
    const { store, report } = createStore();

    store.dispatch(tradingQuotesReceived({ type: 'buy', count: 2, input: 'base-currency' }));

    expect(report).toHaveBeenCalledWith({
        type: events.tradeReceivedQuotesEvent.name,
        payload: { type: 'buy', count: 2, input: 'base-currency' },
    });
});

it.each([
    [TorStatus.Disabled, TorStatus.Enabled],
    [TorStatus.Enabled, TorStatus.Disabled],
])('drops the cached catalogs when Tor goes from %s to %s', (from, to) => {
    const { store, queryClient } = createStore(from);

    store.dispatch(torActions.setTorStatus(to));

    expect(queryClient.getQueryData(buyCatalogQueryKey)).toBeUndefined();
});

it('keeps the cached catalogs while Tor stays enabled', () => {
    const { store, queryClient } = createStore(TorStatus.Enabled);

    store.dispatch(torActions.setTorStatus(TorStatus.Slow));

    expect(queryClient.getQueryData(buyCatalogQueryKey)).toEqual({ country: 'CZ' });
});
