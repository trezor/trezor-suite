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
    selectSuiteLifecycle,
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
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import {
    type InitTokenDefinitionsThunkDeps,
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
    transactionsActions,
    updateMissingTxFiatRatesThunk,
} from '@suite-common/wallet-core';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type WalletConnectInitThunkDeps,
    walletConnectInitThunk,
    walletConnectInitialState,
} from '@suite-common/walletconnect';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import TrezorConnect from '@trezor/connect';
import { asGetter, mock, mockNotExpected } from '@trezor/dependency-injection';
import { noopCreateLogger } from '@trezor/logger';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';
import { createDeferred, resolveAfter } from '@trezor/utils';

import {
    type InitThunkDesktopApiDep,
    type InitThunkState,
    initThunk,
} from '#src/actions/suite/initAction';
import { BACKENDS_INIT_TIMEOUT_MS, BACKENDS_POLL_INTERVAL_MS } from '#src/constants/suite/backends';
import { prepareSuiteMiddleware } from '#src/middlewares/suite/suiteMiddleware';
import { createWalletReducer } from '#src/reducers/wallet/walletReducer';
import {
    type LoadStoredTransactions,
    type LoadStoredTransactionsDep,
} from '#src/storage/createLoadStoredTransactions';
import { type StoredTransactions } from '#src/storage/readStoredTransactions';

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
            transactionsActions.restoreTransactions.type,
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
            periodicCheckTokenDefinitionsThunk.pending.type,
            initTokenDefinitionsThunk.pending.type,
            initTokenDefinitionsThunk.fulfilled.type,
            periodicCheckTokenDefinitionsThunk.fulfilled.type,
            periodicFetchFiatRatesThunk.pending.type,
            fetchFiatRatesThunk.pending.type,
            fetchFiatRatesThunk.fulfilled.type,
            periodicFetchFiatRatesThunk.fulfilled.type,
            periodicFetchFiatRatesThunk.pending.type,
            fetchFiatRatesThunk.pending.type,
            fetchFiatRatesThunk.fulfilled.type,
            periodicFetchFiatRatesThunk.fulfilled.type,
            updateMissingTxFiatRatesThunk.pending.type,
            updateMissingTxFiatRatesThunk.fulfilled.type,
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
            transactionsActions.restoreTransactions.type,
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
            periodicCheckTokenDefinitionsThunk.pending.type,
            initTokenDefinitionsThunk.pending.type,
            initTokenDefinitionsThunk.fulfilled.type,
            periodicCheckTokenDefinitionsThunk.fulfilled.type,
            periodicFetchFiatRatesThunk.pending.type,
            fetchFiatRatesThunk.pending.type,
            fetchFiatRatesThunk.fulfilled.type,
            periodicFetchFiatRatesThunk.fulfilled.type,
            periodicFetchFiatRatesThunk.pending.type,
            fetchFiatRatesThunk.pending.type,
            fetchFiatRatesThunk.fulfilled.type,
            periodicFetchFiatRatesThunk.fulfilled.type,
            updateMissingTxFiatRatesThunk.pending.type,
            updateMissingTxFiatRatesThunk.fulfilled.type,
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
            transactionsActions.restoreTransactions.type,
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
    WithServices<InitThunkDesktopApiDep & LoadStoredTransactionsDep>;

const noStoredTransactions: LoadStoredTransactions = () =>
    Promise.resolve({ txs: [], phishing: [] });

const initStore = (state: InitThunkState, loadStoredTransactions = noStoredTransactions) => {
    const memoryHistory = createMemoryHistory();
    const suiteRouterHistory = createSuiteRouterHistory({ history: memoryHistory });
    const { services } = createTestCompositionRoot<InitActionTestDeps, InitThunkState>({
        services: () => ({
            ...createDesktopApiDep(),
            loadStoredTransactions,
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

            expect(store.getActions().map(({ type }) => type)).toEqual(actions);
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

    it('starts loading the stored transactions at once, and Connect only with them in the state', async () => {
        const storedTransactions = createDeferred<StoredTransactions>();
        const loadStoredTransactions = mock(() => storedTransactions.promise);
        const { store } = initStore(getInitialState(), loadStoredTransactions);
        const getActionTypes = () => store.getActions().map(({ type }) => type);

        const init = store.dispatch(initThunk());
        expect(loadStoredTransactions).toHaveBeenCalledTimes(1);

        await resolveAfter(0);
        expect(getActionTypes()).toContain(initialRedirectionThunk.fulfilled.type);
        expect(getActionTypes()).not.toContain(connectInitThunk.pending.type);

        const transactions = { txs: [], phishing: [{ key: mockAccountKey(), value: ['txid'] }] };
        storedTransactions.resolve(transactions);
        await init;

        expect(store.getActions()).toContainEqual(
            transactionsActions.restoreTransactions(transactions),
        );
        expect(getActionTypes()).toContain(connectInitThunk.pending.type);
    });

    it.each<[string, LoadStoredTransactions, string]>([
        ['cannot be loaded', () => Promise.reject(new Error('unreadable')), 'unreadable'],
        [
            'cannot be restored',
            () => {
                const descriptor = asAccountDescriptor('not-a-descriptor');

                return Promise.resolve({
                    txs: [{ tx: testMocks.getWalletTransaction({ descriptor }), order: 0 }],
                    phishing: [],
                });
            },
            expect.stringContaining('not-a-descriptor'),
        ],
    ])('stops before Connect when the stored transactions %s', async (_, load, error) => {
        const consoleError = jest.spyOn(console, 'error').mockImplementation();
        const { store } = initStore(getInitialState(), load);

        await store.dispatch(initThunk());

        expect(store.getActions().map(({ type }) => type)).not.toContain(
            connectInitThunk.pending.type,
        );
        expect(selectSuiteLifecycle(store.getState())).toEqual({ status: 'db-corrupted', error });

        consoleError.mockRestore();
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
        expect(actionTypes).not.toContain(periodicCheckTokenDefinitionsThunk.pending.type);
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
            BACKENDS_POLL_INTERVAL_MS,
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
