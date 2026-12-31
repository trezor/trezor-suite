import { type Reducer } from '@reduxjs/toolkit';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import {
    getRoute,
    onLocationChangeThunk,
    routerLocationChange,
    routerReducer,
} from '@suite/router';
import { createRouterStateMock } from '@suite/router/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mock } from '@trezor/dependency-injection';

import {
    type PrepareAnalyticsMiddlewareDeps,
    prepareAnalyticsMiddleware,
} from './analyticsMiddleware';
import { type MockSuiteState, mockInitialAppState } from '../../../mocks/mockInitialAppState';

const initStore = (status: 'initial' | 'loading' | 'ready') => {
    const services: DesktopAnalyticsDep = {
        analytics: mockDesktopAnalytics(mock<DesktopAnalyticsDep['analytics']['report']>()),
    };
    const initialState: MockSuiteState = {
        ...mockInitialAppState,
        suiteLifecycle: { ...mockInitialAppState.suiteLifecycle, lifecycle: { status } },
        router: createRouterStateMock({ route: undefined }),
    };
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => ({
        ...state,
        router: routerReducer(state.router, action),
    });
    const { store } = createTestCompositionRoot<PrepareAnalyticsMiddlewareDeps, MockSuiteState>({
        preloadedState: initialState,
        reducer,
        middleware: [prepareAnalyticsMiddleware(() => ({ services }))],
        services: () => services,
    }).services;

    return { store, services };
};

describe('Router analytics middleware', () => {
    it.each([
        [{ pathname: '/', search: '?uri=bitcoin%3Aaddress' }, '/'],
        [
            { pathname: '/coinmarket-redirect', hash: '#detail/btc/normal/0/id' },
            '/coinmarket-redirect',
        ],
        [
            { pathname: '/coinmarket-redirect/', hash: '#detail/btc/normal/0/id' },
            '/coinmarket-redirect/',
        ],
        [
            { pathname: '/connect-popup/', hash: '#extension-id=id&message=%7B%7D' },
            '/connect-popup/',
        ],
        [{ pathname: '/accounts', hash: '#/btc/0/taproot' }, '/accounts#/btc/0/taproot'],
        [
            { pathname: '/accounts', search: '?uri=x', hash: '#/btc/0/coinjoin' },
            '/accounts#/btc/0/taproot',
        ],
    ] as const)('reports only the page path and route params of %j', (location, reportedUrl) => {
        const { store, services } = initStore('ready');

        store.dispatch(onLocationChangeThunk(location));
        store.dispatch(onLocationChangeThunk({ pathname: '/settings', search: '', hash: '' }));

        expect(jest.mocked(services.analytics.report).mock.calls).toEqual([
            [
                expect.objectContaining({
                    payload: { prevRouterUrl: '/', nextRouterUrl: reportedUrl },
                }),
            ],
            [
                expect.objectContaining({
                    payload: { prevRouterUrl: reportedUrl, nextRouterUrl: '/settings' },
                }),
            ],
        ]);
    });
});

describe('Earn entry analytics middleware', () => {
    it.each(['initial', 'loading', 'ready'] as const)(
        'reports one direct entry while Suite is %s',
        status => {
            const { store, services } = initStore(status);
            const route = getRoute('suite-earn');
            if (route?.name !== 'suite-earn') throw new Error('The Earn route is missing');

            const action = routerLocationChange({
                pathname: '/earn',
                app: 'earn',
                route,
                params: undefined,
            });

            store.dispatch(action);
            store.dispatch(action);

            const entries = jest
                .mocked(services.analytics.report)
                .mock.calls.filter(([event]) => event.type === 'yield/earn-entry');
            expect(entries).toEqual([[{ type: 'yield/earn-entry', payload: { from: 'unknown' } }]]);
        },
    );
});
