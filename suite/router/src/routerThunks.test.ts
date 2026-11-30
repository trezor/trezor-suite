import { createMemoryHistory } from 'history';

import { locksInitialState, locksReducer } from '@suite/locks';
import { modalReducer } from '@suite/modal';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { asNetworkSymbol } from '@suite-common/wallet-config';

import * as fixtures from './__fixtures__/routerThunks';
import { createSuiteRouterHistory } from './createSuiteRouterHistory';
import { routerReducer } from './routerReducer';
import {
    type GotoThunkDeps,
    type GotoThunkState,
    closeModalAppThunk,
    goBackThunk,
    gotoThunk,
    initialRedirectionThunk,
    onLocationChangeThunk,
    routerInitThunk,
} from './routerThunks';

const EMPTY_ACTION = { type: 'foo' };

const defaultLocation = {
    pathname: '/',
    state: undefined,
    key: '',
    hash: '',
    search: '',
} as const;

const getInitialState = (state?: {
    router?: Record<string, unknown>;
    locks?: Partial<GotoThunkState['locks']>;
}): GotoThunkState => {
    const router = state?.router;
    const locks = state?.locks;

    return {
        router: {
            ...routerReducer(undefined, EMPTY_ACTION),
            ...router,
        } as GotoThunkState['router'],
        modal: modalReducer(undefined, EMPTY_ACTION),
        locks: {
            ...locksInitialState,
            ...locks,
        },
    };
};

const initStore = (state: GotoThunkState, history = createMemoryHistory()) => {
    const suiteRouterHistory = createSuiteRouterHistory({ history });
    const { store } = createTestCompositionRoot<GotoThunkDeps, GotoThunkState>({
        reducer: {
            router: routerReducer,
            modal: modalReducer,
            locks: locksReducer,
        },
        preloadedState: state,
        services: () => ({ suiteRouterHistory }),
    }).services;

    return { store, suiteRouterHistory };
};

describe('Router thunks', () => {
    fixtures.init.forEach(f => {
        it(`init: ${f.description}`, () => {
            const state = getInitialState(f.state);
            const { store, suiteRouterHistory } = initStore(state);
            suiteRouterHistory.navigate(defaultLocation);
            store.dispatch(routerInitThunk());
            if (f.result) {
                expect(store.getState().router).toEqual(f.result);
            } else {
                const actionsWithoutThunkLifecycleEvents = store
                    .getActions()
                    .filter(a => !a.type.startsWith(routerInitThunk.typePrefix));
                expect(actionsWithoutThunkLifecycleEvents.length).toEqual(0);
            }
        });
    });

    fixtures.goto.forEach(f => {
        it(`goto: ${f.description}`, () => {
            const state = getInitialState(f.state);
            const { store, suiteRouterHistory } = initStore(state);
            suiteRouterHistory.navigate({ ...defaultLocation, hash: `#${f.hash}` });
            store.dispatch(onLocationChangeThunk(suiteRouterHistory.getLocation()));

            store.dispatch(
                gotoThunk({
                    routeName: f.url as Parameters<typeof gotoThunk>[0]['routeName'],
                    preserveParams: f.preserveHash,
                }),
            );
            if (f.result) {
                expect(
                    suiteRouterHistory.getLocation().pathname +
                        suiteRouterHistory.getLocation().hash,
                ).toEqual(f.result);
            }
        });
    });

    const goBackToEarn = () => goBackThunk({ fallback: { routeName: 'suite-earn' } });

    it('goBack: returns to the previous history entry', () => {
        const state = getInitialState({ router: { loaded: true } });
        const { store, suiteRouterHistory } = initStore(state);
        suiteRouterHistory.navigate({ ...defaultLocation, pathname: '/' });
        suiteRouterHistory.navigate({ ...defaultLocation, pathname: '/earn/yield/deposit' });

        store.dispatch(goBackToEarn());

        expect(suiteRouterHistory.getLocation().pathname).toEqual('/');
    });

    it('goBack: keeps a direct link out of the history of its fallback pages', () => {
        const entryState = { source: 'external' };
        const history = createMemoryHistory({
            initialEntries: [
                { pathname: '/accounts/send', hash: '#/eth/2/normal', state: entryState },
            ],
        });
        const { store, suiteRouterHistory } = initStore(getInitialState(), history);
        store.dispatch(routerInitThunk());

        store.dispatch(
            goBackThunk({ fallback: { routeName: 'wallet-index', preserveParams: true } }),
        );
        expect(suiteRouterHistory.getLocation()).toMatchObject({
            pathname: '/accounts',
            hash: '#/eth/2/normal',
        });

        store.dispatch(goBackToEarn());
        expect(suiteRouterHistory.getLocation().pathname).toBe('/earn');
        expect(history.index).toBe(0);
        expect(history.location.state).toEqual(entryState);
    });

    it('goBack: stays on the current entry while the router is locked', () => {
        const state = getInitialState({ locks: { router: 1 }, router: { loaded: true } });
        const { store, suiteRouterHistory } = initStore(state);
        suiteRouterHistory.navigate({ ...defaultLocation, pathname: '/earn' });
        suiteRouterHistory.navigate({ ...defaultLocation, pathname: '/earn/yield/deposit' });

        store.dispatch(goBackToEarn());

        expect(suiteRouterHistory.getLocation().pathname).toEqual('/earn/yield/deposit');
    });

    it('restores the staking product and account through Back and Forward', () => {
        const history = createMemoryHistory({
            initialEntries: ['/earn/staking/trx#/trx/2/normal'],
        });
        const { store, suiteRouterHistory } = initStore(getInitialState(), history);
        const unlisten = suiteRouterHistory.listen(({ location }) => {
            store.dispatch(onLocationChangeThunk(location));
        });

        const accountParams = {
            symbol: asNetworkSymbol('trx'),
            accountIndex: 2,
            accountType: 'normal',
        } as const;

        store.dispatch(routerInitThunk());
        store.dispatch(gotoThunk({ routeName: 'earn-staking-trx-vote', params: accountParams }));
        expect(suiteRouterHistory.getLocation()).toMatchObject({
            pathname: '/earn/staking/trx/vote',
            hash: '#/trx/2/normal',
        });

        history.back();
        expect(store.getState().router.route?.name).toBe('earn-staking-trx');
        expect(store.getState().router.params).toEqual(accountParams);

        history.forward();
        expect(store.getState().router.route?.name).toBe('earn-staking-trx-vote');
        expect(store.getState().router.params).toEqual(accountParams);

        unlisten();
    });

    it(`onLocationChange with lock`, () => {
        const state = getInitialState({
            locks: { router: 1 },
            router: { loaded: true },
        });
        const { store } = initStore(state);
        store.dispatch(onLocationChangeThunk({ pathname: '/' }));
        const actionsWithoutThunkLifecycleEvents = store
            .getActions()
            .filter(a => !a.type.startsWith(onLocationChangeThunk.typePrefix));
        expect(actionsWithoutThunkLifecycleEvents.length).toEqual(0);
    });

    it('closeModalApp', () => {
        const state = getInitialState({ router: { pathname: '/firmware' } });
        const { store, suiteRouterHistory } = initStore(state);
        suiteRouterHistory.navigate({
            ...defaultLocation,
            pathname: '/accounts/send',
        });

        store.dispatch(closeModalAppThunk());
        expect(store.getState().router.app).toEqual('wallet');
        expect(store.getState().router.pathname).toEqual('/accounts/send');
    });

    fixtures.initialRedirection.forEach(f => {
        it(`initialRedirection: ${f.description}`, () => {
            const { store, suiteRouterHistory } = initStore(getInitialState());

            suiteRouterHistory.navigate({
                ...defaultLocation,
                pathname: f.pathname || '/',
            });

            store.dispatch(initialRedirectionThunk());
            expect(store.getState().router.app).toEqual(f.app);
        });
    });
});
