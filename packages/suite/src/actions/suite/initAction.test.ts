import { createMemoryHistory } from 'history';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { prepareFlagsReducer } from '@suite/flags';
import { metadataReducer } from '@suite/metadata';
import { modalReducer, openModal } from '@suite/modal';
import type { GotoThunkDeps, PathString } from '@suite/router';
import {
    createSuiteRouterHistory,
    gotoThunk,
    initialRedirectionThunk,
    lockRouter,
    onLocationChangeThunk,
    routerAppChanged,
    routerInitThunk,
    routerLocationChange,
    routerMiddleware,
    routerReducer,
    selectRouteName,
} from '@suite/router';
import {
    prepareSuiteSettingsReducer,
    suiteSettingsActions,
    suiteSettingsInitialState,
} from '@suite/settings';
import {
    SuiteLifecycleMark,
    onSuiteInit,
    onSuiteReady,
    setConnectInitError,
    suiteLifecycleInitialState,
    suiteLifecycleReducer,
} from '@suite/suite-lifecycle';
import { type ConnectInitThunkDeps, connectInitThunk } from '@suite-common/connect-init';
import {
    mockConnectInitDeviceEventHooks,
    mockConnectInitSettings,
    mockConnectInitUIEventHooks,
    mockCreateTransports,
    mockGetDebugSettings,
    mockGetThpSettings,
} from '@suite-common/connect-init/mocks';
import { prepareDeviceReducer } from '@suite-common/device';
import { firmwareInitialState } from '@suite-common/firmware';
import { geolocationInitialState } from '@suite-common/geolocation';
import {
    fetchConfigThunk,
    initMessageSystemThunk,
    messageSystemActions,
    prepareMessageSystemReducer,
} from '@suite-common/message-system';
import { validJws } from '@suite-common/message-system/src/__fixtures__/messageSystemActions';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type InitPresenceDetectionThunkDeps } from '@suite-common/regions';
import { mockSuiteSync } from '@suite-common/suite-sync/mocks';
import { mockGetAllowPrerelease, mockGetBinFilesBaseUrl } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type InitTokenDefinitionsThunkDeps,
    getTokenDefinitionThunk,
    initTokenDefinitionsThunk,
    periodicCheckTokenDefinitionsThunk,
    tokenDefinitionsInitialState,
} from '@suite-common/token-definitions';
import { mockGetSupportedNetworks } from '@suite-common/wallet-config/mocks';
import {
    type ConfigureBlockchainThunkDeps,
    type ConnectAccountBackendsThunkDeps,
    type PeriodicFetchFiatRatesThunkDeps,
    configureBlockchainThunk,
    connectAccountBackendsThunk,
    feesActions,
    fetchFiatRatesThunk,
    initDevicesThunk,
    periodicFetchFiatRatesThunk,
    preloadFeeInfoThunk,
    setBaseCurrency,
    updateMissingTxFiatRatesThunk,
} from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type WalletConnectInitThunkDeps,
    walletConnectInitThunk,
    walletConnectInitialState,
} from '@suite-common/walletconnect';
import { BLOCKCHAIN, BLOCKCHAIN_EVENT, TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asGetter, mock, mockNotExpected } from '@trezor/dependency-injection';
import { noopCreateLogger } from '@trezor/logger';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';
import { TypedEmitter, createDeferred } from '@trezor/utils';

import {
    type InitThunkDesktopApiDep,
    type InitThunkState,
    initThunk,
} from '#src/actions/suite/initAction';
import { BACKENDS_INIT_TIMEOUT_MS } from '#src/constants/suite/backends';
import { prepareSuiteMiddleware } from '#src/middlewares/suite/suiteMiddleware';
import { createWalletReducer } from '#src/reducers/wallet/walletReducer';

import { mockExtraDependenciesForReducers } from '../../../mocks/mockExtraDependenciesForReducers';

const mockInitPresenceDetection = jest.fn();

jest.mock('@suite-common/regions', () => ({
    ...jest.requireActual('@suite-common/regions'),
    initPresenceDetectionThunk: () => {
        mockInitPresenceDetection();

        return () => Promise.resolve();
    },
}));

const walletReducers = createWalletReducer(mockExtraDependenciesForReducers);

const deviceReducer = prepareDeviceReducer({
    actionTypes: {
        setDeviceMetadata: mockActionType('setDeviceMetadata'),
        setDeviceMetadataPasswords: mockActionType('setDeviceMetadataPasswords'),
        storageLoad: mockActionType('storageLoad'),
    },
    reducers: {
        setDeviceMetadataPasswordsReducer: mockReducer(),
        setDeviceMetadataReducer: mockReducer(),
        storageLoadDevices: mockReducer(),
    },
});
const messageSystemReducer = prepareMessageSystemReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});
const flagsReducer = prepareFlagsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadFlags: mockReducer() },
});
const suiteSettingsReducer = prepareSuiteSettingsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadSuiteSettings: mockReducer() },
});

global.fetch = jest.fn().mockImplementation(() =>
    Promise.resolve({
        ok: true,
        text: () => Promise.resolve(validJws),
    }),
);

const EMPTY_ACTION = { type: 'foo' } as any;

const getInitialState = (): InitThunkState => ({
    networks: mockNetworksState(mockGetSupportedNetworks()),
    suiteLifecycle: suiteLifecycleInitialState,
    suiteSettings: suiteSettingsInitialState,
    flags: flagsReducer(undefined, EMPTY_ACTION),
    router: routerReducer(undefined, EMPTY_ACTION),
    modal: modalReducer(undefined, EMPTY_ACTION),
    wallet: walletReducers(undefined, EMPTY_ACTION),
    messageSystem: messageSystemReducer(undefined, EMPTY_ACTION),
    tokenDefinitions: tokenDefinitionsInitialState,
    walletConnect: walletConnectInitialState,
    device: deviceReducer(undefined, EMPTY_ACTION),
    metadata: metadataReducer(undefined, EMPTY_ACTION),
    firmware: firmwareInitialState,
    geolocation: geolocationInitialState,
});

type Fixture = {
    description: string;
    actions: string[];
    marks: SuiteLifecycleMark[];
    options: {
        initialPath?: string;
        expectedApp?: InitThunkState['router']['app'];
        trezorConnectError?: string;
    };
};

// Init does not wait for these, so their place among its own actions is not fixed.
const backgroundActions: string[] = [
    periodicCheckTokenDefinitionsThunk,
    initTokenDefinitionsThunk,
    getTokenDefinitionThunk,
    periodicFetchFiatRatesThunk,
    fetchFiatRatesThunk,
    updateMissingTxFiatRatesThunk,
].flatMap(({ pending, fulfilled, rejected }) => [pending.type, fulfilled.type, rejected.type]);

const fixtures: Fixture[] = [
    {
        description: 'Successful normal run',
        marks: [SuiteLifecycleMark.Init, SuiteLifecycleMark.Ready],
        options: {
            initialPath: '/accounts',
            expectedApp: 'wallet',
        },
        actions: [
            onSuiteInit.type,
            initDevicesThunk.pending.type,
            initDevicesThunk.fulfilled.type,
            suiteSettingsActions.setLanguage.type,
            initMessageSystemThunk.pending.type,
            fetchConfigThunk.pending.type,
            messageSystemActions.fetchSuccessUpdate.type,
            fetchConfigThunk.fulfilled.type,
            initMessageSystemThunk.fulfilled.type,
            initialRedirectionThunk.pending.type,
            connectInitThunk.pending.type,
            initialRedirectionThunk.fulfilled.type,
            connectInitThunk.fulfilled.type,
            configureBlockchainThunk.pending.type,
            configureBlockchainThunk.fulfilled.type,
            connectAccountBackendsThunk.pending.type,
            preloadFeeInfoThunk.pending.type,
            feesActions.updateMultipleFees.type,
            preloadFeeInfoThunk.fulfilled.type,
            connectAccountBackendsThunk.fulfilled.type,
            routerInitThunk.pending.type,
            onLocationChangeThunk.pending.type,
            routerLocationChange.type,
            routerAppChanged.type,
            walletConnectInitThunk.pending.type,
            onSuiteReady.type,
        ],
    },
    {
        description: 'Successful non-existent path',
        marks: [SuiteLifecycleMark.Init, SuiteLifecycleMark.Ready],
        options: {
            initialPath: '/foo-bar',
            expectedApp: 'unknown',
        },
        actions: [
            onSuiteInit.type,
            initDevicesThunk.pending.type,
            initDevicesThunk.fulfilled.type,
            suiteSettingsActions.setLanguage.type,
            initMessageSystemThunk.pending.type,
            fetchConfigThunk.pending.type,
            messageSystemActions.fetchSuccessUpdate.type,
            fetchConfigThunk.fulfilled.type,
            initMessageSystemThunk.fulfilled.type,
            initialRedirectionThunk.pending.type,
            connectInitThunk.pending.type,
            initialRedirectionThunk.fulfilled.type,
            connectInitThunk.fulfilled.type,
            configureBlockchainThunk.pending.type,
            configureBlockchainThunk.fulfilled.type,
            connectAccountBackendsThunk.pending.type,
            preloadFeeInfoThunk.pending.type,
            feesActions.updateMultipleFees.type,
            preloadFeeInfoThunk.fulfilled.type,
            connectAccountBackendsThunk.fulfilled.type,
            routerInitThunk.pending.type,
            onLocationChangeThunk.pending.type,
            routerLocationChange.type,
            walletConnectInitThunk.pending.type,
            onSuiteReady.type,
        ],
    },
    {
        description: 'TrezorConnect.init throws',
        marks: [SuiteLifecycleMark.Init],
        options: {
            trezorConnectError: 'is broken',
            initialPath: '/version',
            expectedApp: 'version',
        },
        actions: [
            onSuiteInit.type,
            initDevicesThunk.pending.type,
            initDevicesThunk.fulfilled.type,
            suiteSettingsActions.setLanguage.type,
            initMessageSystemThunk.pending.type,
            fetchConfigThunk.pending.type,
            messageSystemActions.fetchSuccessUpdate.type,
            fetchConfigThunk.fulfilled.type,
            initMessageSystemThunk.fulfilled.type,
            initialRedirectionThunk.pending.type,
            gotoThunk.pending.type,
            onLocationChangeThunk.pending.type,
            routerLocationChange.type,
            routerAppChanged.type,
            lockRouter.type,
            connectInitThunk.pending.type,
            onLocationChangeThunk.fulfilled.type,
            gotoThunk.fulfilled.type,
            initialRedirectionThunk.fulfilled.type,
            connectInitThunk.rejected.type,
            setConnectInitError.type,
        ],
    },
];

const createDesktopApiDep = (): InitThunkDesktopApiDep => ({
    desktopApi: {
        setAutomaticUpdateEnabled: mock(),
        getBioAuthSettings: mock(() => Promise.resolve({ enabled: false })),
        getBioAuthStatus: mock(() => Promise.resolve(false)),
        isBioAuthAvailable: mock(() => Promise.resolve(false)),
        on: mock(),
    },
});

type InitActionTestDeps = ConfigureBlockchainThunkDeps &
    ConnectInitThunkDeps &
    GotoThunkDeps &
    ConnectAccountBackendsThunkDeps &
    InitTokenDefinitionsThunkDeps &
    PeriodicFetchFiatRatesThunkDeps &
    WalletConnectInitThunkDeps &
    InitPresenceDetectionThunkDeps &
    WithServices<InitThunkDesktopApiDep>;

const initStore = (state: InitThunkState) => {
    const memoryHistory = createMemoryHistory();
    const suiteRouterHistory = createSuiteRouterHistory({ history: memoryHistory });
    const { services } = createTestCompositionRoot<InitActionTestDeps, InitThunkState>({
        services: () => ({
            ...createDesktopApiDep(),
            analytics: mockDesktopAnalytics(),
            getTradedAccountKeys: asGetter(() => []),
            connectInitDeviceEventHooks: mockConnectInitDeviceEventHooks(),
            connectInitSettings: mockConnectInitSettings(),
            connectInitUIEventHooks: mockConnectInitUIEventHooks(),
            createLogger: noopCreateLogger,
            createTransports: mockCreateTransports(),
            getAllowPrerelease: mockGetAllowPrerelease(),
            getBinFilesBaseUrl: mockGetBinFilesBaseUrl(),
            getDebugSettings: mockGetDebugSettings(),
            getIsWindowVisible: asGetter(() => true),
            getThpSettings: mockGetThpSettings(),
            getTokenDefinitionsEnabledNetworks: asGetter(
                () => state.wallet.settings.enabledNetworks,
            ),
            suiteRouterHistory,
            requestPopupCall: mockNotExpected('requestPopupCall'),
            readDevicePresenceSignals: mockNotExpected('readDevicePresenceSignals'),
        }),
        middleware: [
            prepareSuiteMiddleware(() => ({ services: { suiteSync: mockSuiteSync() } })),
            routerMiddleware(() => ({})),
        ],
        reducer: (currentState = state, action) => ({
            ...currentState,
            suiteLifecycle: suiteLifecycleReducer(currentState.suiteLifecycle, action),
            suiteSettings: suiteSettingsReducer(currentState.suiteSettings, action),
            router: routerReducer(currentState.router, action),
            wallet: walletReducers(currentState.wallet, action),
        }),
        preloadedState: state,
    });

    return {
        store: services.store,
        suiteRouterHistory,
    };
};

describe('Suite init thunk', () => {
    // jsdom has no User Timing.
    const performanceMark = mock<Performance['mark']>();

    beforeAll(() => {
        performance.mark = performanceMark;
        performance.measure = mock<Performance['measure']>();
    });

    beforeEach(() => {
        performanceMark.mockClear();
    });

    fixtures.forEach(({ description, options, actions, marks }) => {
        it(description, async () => {
            const { store, suiteRouterHistory } = initStore(getInitialState());

            if (options?.initialPath) {
                suiteRouterHistory.navigate({ pathname: options.initialPath as PathString });
            }

            if (options?.trezorConnectError) {
                jest.spyOn(TrezorConnect, 'init').mockImplementation(() => {
                    throw new Error(options.trezorConnectError);
                });

                try {
                    await store.dispatch(initThunk());
                } catch (err) {
                    expect(err.message).toEqual(options.trezorConnectError);
                }
            } else {
                await expect(store.dispatch(initThunk())).resolves.not.toThrow();
            }

            const initActions = store
                .getActions()
                .map(({ type }) => type)
                .filter(type => !backgroundActions.includes(type));
            expect(initActions).toEqual(actions);
            expect(performanceMark.mock.calls.map(([name]) => name)).toEqual(marks);

            if (options?.expectedApp) {
                expect(store.getState().router.app).toEqual(options.expectedApp);
            }
        });
    });

    it('starts presence detection', async () => {
        const { store } = initStore(getInitialState());
        mockInitPresenceDetection.mockClear();

        await store.dispatch(initThunk());

        expect(mockInitPresenceDetection).toHaveBeenCalledTimes(1);
    });
});

describe('Suite init thunk with a custom backend', () => {
    type Backends = NonNullable<InitThunkState['wallet']['blockchain'][typeof btc]>['backends'];

    const btc = asNetworkSymbol('btc');
    const ltc = asNetworkSymbol('ltc');
    const customBackend: Backends = {
        selected: 'electrum',
        urls: { electrum: ['unreachable.example:50001:t'] },
    };

    type GetStateWithBtcAccountParams = {
        backends: Backends;
        isConnected?: boolean;
        // what the BLOCKCHAIN.ERROR event of a failed connection leaves in the state
        error?: string;
    };

    const getStateWithBtcAccount = ({
        backends,
        isConnected = false,
        error,
    }: GetStateWithBtcAccountParams): InitThunkState => {
        const state = getInitialState();

        return {
            ...state,
            wallet: {
                ...state.wallet,
                accounts: [mockWalletAccount({ symbol: btc })],
                settings: { ...state.wallet.settings, enabledNetworks: [btc] },
                blockchain: {
                    ...state.wallet.blockchain,
                    [btc]: {
                        ...state.wallet.blockchain[btc]!,
                        backends,
                        connected: isConnected,
                        error,
                    },
                },
            },
        };
    };

    const withConnectedLtcAccount = (state: InitThunkState): InitThunkState => ({
        ...state,
        wallet: {
            ...state.wallet,
            accounts: [...state.wallet.accounts, mockWalletAccount({ symbol: ltc })],
            settings: {
                ...state.wallet.settings,
                enabledNetworks: [...state.wallet.settings.enabledNetworks, ltc],
            },
            blockchain: {
                ...state.wallet.blockchain,
                [ltc]: { ...state.wallet.blockchain[ltc]!, connected: true },
            },
        },
    });

    const dispatchInit = async (
        state: InitThunkState,
        reconnectResult: ReturnType<typeof TrezorBlockchain.unsubscribeFiatRates>,
        elapsedMs = BACKENDS_INIT_TIMEOUT_MS,
    ) => {
        jest.spyOn(TrezorBlockchain, 'unsubscribeFiatRates').mockReturnValue(reconnectResult);

        const { store, suiteRouterHistory } = initStore(state);
        suiteRouterHistory.navigate({ pathname: '/accounts' });

        const init = store.dispatch(initThunk());
        await jest.advanceTimersByTimeAsync(elapsedMs);
        await init;

        return store;
    };

    const hangingReconnect = () => new Promise<never>(() => {});
    const failedReconnect = () =>
        Promise.resolve({
            success: false,
            error: { message: 'connect failed', code: 'Backend_Error' },
        } as const);
    const successfulReconnect = () =>
        Promise.resolve({ success: true, payload: { subscribed: false } } as const);

    const getOpenedModalPayloads = (store: Awaited<ReturnType<typeof dispatchInit>>) =>
        store
            .getActions()
            .filter(openModal.match)
            .map(({ payload }) => payload);

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.useFakeTimers({ legacyFakeTimers: false });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('stops waiting for a custom backend that is still connecting, without opening settings', async () => {
        const store = await dispatchInit(
            getStateWithBtcAccount({ backends: customBackend }),
            hangingReconnect(),
        );

        expect(store.getActions().map(({ type }) => type)).toContain(onSuiteReady.type);
        expect(selectRouteName(store.getState())).toBe('wallet-index');
        expect(getOpenedModalPayloads(store)).toEqual([]);
    });

    it('does not fetch rates before the custom backends are set in Connect', async () => {
        jest.spyOn(TrezorBlockchain, 'setCustomBackend').mockReturnValue(hangingReconnect());

        const store = await dispatchInit(
            getStateWithBtcAccount({ backends: customBackend }),
            successfulReconnect(),
        );

        const actionTypes = store.getActions().map(({ type }) => type);
        expect(actionTypes).toContain(onSuiteReady.type);
        expect(actionTypes).not.toContain(periodicFetchFiatRatesThunk.pending.type);
    });

    it('opens the settings of a custom backend that failed to connect', async () => {
        const store = await dispatchInit(
            getStateWithBtcAccount({ backends: customBackend, error: 'connect failed' }),
            failedReconnect(),
        );

        expect(selectRouteName(store.getState())).toBe('settings-coins');
        expect(getOpenedModalPayloads(store)).toEqual([
            { type: 'advanced-coin-settings', symbol: btc },
        ]);
    });

    it('does not open settings when more than one custom backend failed to connect', async () => {
        const state = getStateWithBtcAccount({ backends: customBackend, error: 'connect failed' });
        const store = await dispatchInit(
            {
                ...state,
                wallet: {
                    ...state.wallet,
                    accounts: [...state.wallet.accounts, mockWalletAccount({ symbol: ltc })],
                    settings: { ...state.wallet.settings, enabledNetworks: [btc, ltc] },
                    blockchain: {
                        ...state.wallet.blockchain,
                        [ltc]: {
                            ...state.wallet.blockchain[ltc]!,
                            backends: customBackend,
                            error: 'connect failed',
                        },
                    },
                },
            },
            failedReconnect(),
        );

        expect(selectRouteName(store.getState())).toBe('wallet-index');
        expect(getOpenedModalPayloads(store)).toEqual([]);
    });

    it('stays on the requested route when the custom backend is connected', async () => {
        const store = await dispatchInit(
            getStateWithBtcAccount({ backends: customBackend, isConnected: true }),
            successfulReconnect(),
        );

        expect(selectRouteName(store.getState())).toBe('wallet-index');
        expect(getOpenedModalPayloads(store)).toEqual([]);
    });

    it('does not open settings while offline', async () => {
        const state = getStateWithBtcAccount({ backends: customBackend, error: 'connect failed' });
        const store = await dispatchInit(
            { ...state, suiteLifecycle: { ...state.suiteLifecycle, online: false } },
            failedReconnect(),
        );

        expect(selectRouteName(store.getState())).toBe('wallet-index');
        expect(getOpenedModalPayloads(store)).toEqual([]);
    });

    it('leaves loading once another network connects, without opening settings', async () => {
        const store = await dispatchInit(
            withConnectedLtcAccount(getStateWithBtcAccount({ backends: customBackend })),
            hangingReconnect(),
            0,
        );

        expect(store.getActions().map(({ type }) => type)).toContain(onSuiteReady.type);
        expect(selectRouteName(store.getState())).toBe('wallet-index');
        expect(getOpenedModalPayloads(store)).toEqual([]);
    });

    it('stays on the requested route when only default backends are used', async () => {
        const store = await dispatchInit(
            getStateWithBtcAccount({ backends: {} }),
            hangingReconnect(),
        );

        expect(store.getActions().map(({ type }) => type)).toContain(onSuiteReady.type);
        expect(selectRouteName(store.getState())).toBe('wallet-index');
        expect(getOpenedModalPayloads(store)).toEqual([]);
    });
});

describe('Suite init thunk with token definitions still loading', () => {
    const eth = asNetworkSymbol('eth');
    const btc = asNetworkSymbol('btc');

    const getStateWithEthAccount = (): InitThunkState => {
        const state = getInitialState();

        return {
            ...state,
            wallet: {
                ...state.wallet,
                accounts: [mockWalletAccount({ symbol: eth }), mockWalletAccount({ symbol: btc })],
                settings: { ...state.wallet.settings, enabledNetworks: [eth, btc] },
            },
        };
    };

    const setup = () => {
        const definitions = createDeferred<string[]>();
        jest.spyOn(global, 'fetch').mockImplementation(url =>
            Promise.resolve({
                ok: true,
                text: () => Promise.resolve(validJws),
                json: () =>
                    String(url).includes('definitions') ? definitions.promise : Promise.resolve({}),
            } as Response),
        );

        const emitter = new TypedEmitter<any>();
        jest.spyOn(TrezorBlockchain, 'on').mockImplementation((event, listener) =>
            emitter.on(event, listener),
        );
        jest.spyOn(TrezorBlockchain, 'off').mockImplementation((event, listener) =>
            emitter.off(event, listener),
        );
        // the same order of events as in TrezorBlockchain
        const connectNetwork = (shortcut: string, identity?: string) => {
            const payload = { coin: { shortcut }, identity, url: 'wss://backend.example' };
            emitter.emit(BLOCKCHAIN_EVENT, {
                event: BLOCKCHAIN_EVENT,
                type: BLOCKCHAIN.CONNECT,
                payload,
            });
            emitter.emit(BLOCKCHAIN.CONNECT, payload);
        };

        jest.spyOn(TrezorBlockchain, 'unsubscribeFiatRates').mockReturnValue(new Promise(() => {}));

        const { store, suiteRouterHistory } = initStore(getStateWithEthAccount());
        suiteRouterHistory.navigate({ pathname: '/accounts' });
        const init = store.dispatch(initThunk());

        return {
            store,
            init,
            connectNetwork,
            getListenerCount: () => emitter.listenerCount(BLOCKCHAIN.CONNECT),
            loadDefinitions: () => definitions.resolve([]),
            getActionTypes: () => store.getActions().map(({ type }) => type),
        };
    };

    const flush = () => jest.advanceTimersByTimeAsync(0);

    beforeEach(() => {
        jest.restoreAllMocks();
        jest.useFakeTimers({ legacyFakeTimers: false });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('is ready right after the first network connects, without waiting for them', async () => {
        const { init, connectNetwork, getActionTypes, getListenerCount } = setup();

        await flush();
        expect(getActionTypes()).not.toContain(onSuiteReady.type);

        // no timer runs from here on, so a poll would not notice the connection
        connectNetwork('btc');
        await init;

        const actionTypes = getActionTypes();
        expect(actionTypes).toContain(onSuiteReady.type);
        expect(actionTypes).not.toContain(getTokenDefinitionThunk.fulfilled.type);
        expect(actionTypes).not.toContain(periodicFetchFiatRatesThunk.pending.type);
        expect(getListenerCount()).toBe(0);
    });

    it('starts loading them before it is ready', async () => {
        const { init, connectNetwork, getActionTypes } = setup();

        await flush();
        connectNetwork('btc');
        await init;

        const actionTypes = getActionTypes();
        const definitionsStarted = actionTypes.indexOf(getTokenDefinitionThunk.pending.type);
        expect(definitionsStarted).toBeGreaterThan(-1);
        expect(definitionsStarted).toBeLessThan(actionTypes.indexOf(onSuiteReady.type));
    });

    it('keeps loading when only the connection of an account identity is up', async () => {
        const { connectNetwork, getActionTypes } = setup();

        await flush();
        connectNetwork('eth', 'identity');
        await flush();

        expect(getActionTypes()).not.toContain(onSuiteReady.type);
    });

    it('fetches rates once they are loaded, in the currency selected by then', async () => {
        const { store, init, connectNetwork, loadDefinitions, getActionTypes } = setup();

        await flush();
        connectNetwork('btc');
        await init;
        store.dispatch(setBaseCurrency('eur'));

        loadDefinitions();
        await flush();

        const actionTypes = getActionTypes();
        expect(actionTypes.lastIndexOf(getTokenDefinitionThunk.fulfilled.type)).toBeLessThan(
            actionTypes.indexOf(periodicFetchFiatRatesThunk.pending.type),
        );
        expect(actionTypes).toContain(updateMissingTxFiatRatesThunk.pending.type);
        expect(
            store
                .getActions()
                .filter(periodicFetchFiatRatesThunk.pending.match)
                .map(({ meta }) => meta.arg),
        ).toEqual([
            { rateType: 'current', localCurrency: 'eur' },
            { rateType: 'lastWeek', localCurrency: 'eur' },
        ]);
    });
});
