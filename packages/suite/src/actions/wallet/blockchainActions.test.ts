import { type TranslationKey } from '@suite/intl';
import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { type DeviceRootState, deviceInitialState } from '@suite-common/device';
import { type NetworksRootState } from '@suite-common/networks';
import { mockGetAccountSyncInterval, mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    createTestCompositionRoot,
    filterThunkActionTypes,
    testMocks,
} from '@suite-common/test-utils';
import {
    type NotificationsState,
    createNotificationsReducer,
    notificationsActions,
} from '@suite-common/toast-notifications';
import {
    type TokenDefinitionsRootState,
    tokenDefinitionsInitialState,
} from '@suite-common/token-definitions';
import { type TradingRootState, prepareTradingReducer } from '@suite-common/trading';
import {
    asNetworkSymbol,
    registerLegacyCustomEvmNetwork,
    unregisterLegacyNetwork,
} from '@suite-common/wallet-config';
import { mockGetSupportedNetworks } from '@suite-common/wallet-config/mocks';
import {
    type AccountsRootState,
    type AccountsState,
    type BlockchainRootState,
    type BlockchainState,
    type FeesRootState,
    type InitBlockchainThunkDeps,
    type StellarContractTokensRootState,
    type SyncAccountsWithBlockchainThunkDeps,
    type TransactionsRootState,
    type TransactionsState,
    type WalletSettingsRootState,
    blockchainActions,
    feesReducer,
    fetchAndUpdateAccountThunk,
    initBlockchainThunk,
    initialWalletSettingsState,
    onBlockMinedThunk,
    onBlockchainConnectThunk,
    onBlockchainDisconnectThunk,
    onBlockchainNotificationThunk,
    preloadFeeInfoThunk,
    prepareAccountsReducer,
    prepareBlockchainReducer,
    prepareTransactionsReducer,
    setCustomBackendThunk,
    stellarContractTokensInitialState,
} from '@suite-common/wallet-core';
import { type FeesState } from '@suite-common/wallet-types';
import { mockSolanaStakingAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { BLOCKCHAIN, BLOCKCHAIN_EVENT, TrezorBlockchain } from '@trezor/blockchain-core';
import { PROTO } from '@trezor/connect';
import { asGetter } from '@trezor/dependency-injection';
import { DEFAULT_ACCOUNT_SYNC_INTERVAL } from '@trezor/network-module-suite-common-types';
import { typedObjectKeys } from '@trezor/utils';

import * as fixtures from './__fixtures__/blockchainActions';
import { mockExtraDependenciesForReducers } from '../../../mocks/mockExtraDependenciesForReducers';

const accountsReducer = prepareAccountsReducer(mockExtraDependenciesForReducers);
const blockchainReducer = prepareBlockchainReducer(mockExtraDependenciesForReducers);
const tradingReducer = prepareTradingReducer(mockExtraDependenciesForReducers);
const transactionsReducer = prepareTransactionsReducer(mockExtraDependenciesForReducers);

const TrezorConnect = testMocks.getTrezorConnectMock();
const btcSymbol = asNetworkSymbol('btc');

const { reducer: notificationsReducer } = createNotificationsReducer<TranslationKey>();

interface Args {
    accounts?: AccountsState;
    blockchain?: Partial<BlockchainState>;
    fees?: Partial<FeesState>;
    transactions?: TransactionsState['transactions'];
}

// These fixtures exercise several blockchain thunks plus notification and window-dependent behavior.
type State = AccountsRootState &
    BlockchainRootState &
    DeviceRootState &
    FeesRootState &
    NetworksRootState &
    StellarContractTokensRootState &
    TokenDefinitionsRootState &
    TradingRootState &
    TransactionsRootState &
    WalletSettingsRootState & {
        notifications: NotificationsState<TranslationKey>;
        suite: {
            device: { state: { staticSessionId: string } };
            settings: { debug: { showDebugMenu: boolean } };
        };
        window: { isVisible: boolean };
    };

const getInitialState = (
    { accounts, transactions, blockchain, fees }: Args = {},
    action: any = { type: 'initial' },
): State => ({
    networks: mockNetworksState(mockGetSupportedNetworks()),
    wallet: {
        accounts: accountsReducer(accounts, action),
        transactions: transactionsReducer(
            {
                transactions: transactions || {},
                phishing: {},
                fetchStatusDetail: {},
            },
            action,
        ),
        blockchain: {
            ...blockchainReducer(undefined, action),
            ...blockchain,
        },
        fees: {
            ...feesReducer(undefined, action),
            ...fees,
        },
        trading: tradingReducer(undefined, action),
        settings: {
            ...initialWalletSettingsState,
            bitcoinAmountUnit: PROTO.AmountUnit.BITCOIN,
        },
        stellarContractTokens: stellarContractTokensInitialState,
    },
    notifications: notificationsReducer([], action),
    tokenDefinitions: tokenDefinitionsInitialState,
    device: {
        ...deviceInitialState,
        devices: [mockSuiteDevice({ state: { staticSessionId: '1stTestnetAddress@device_id:0' } })], // device is needed for notification/event
    },
    suite: {
        device: { state: { staticSessionId: '1stTestnetAddress@device_id:0' } }, // device is needed for notification/event
        settings: { debug: { showDebugMenu: false } },
    },
    window: {
        isVisible: true,
    },
});

const mockStore = (preloadedState: State) =>
    createTestCompositionRoot<SyncAccountsWithBlockchainThunkDeps & InitBlockchainThunkDeps, State>(
        {
            reducer: (currentState = preloadedState, action) => {
                const state = currentState as State;

                return {
                    ...state,
                    wallet: {
                        ...state.wallet,
                        accounts: accountsReducer(state.wallet.accounts, action),
                        transactions: transactionsReducer(state.wallet.transactions, action),
                        blockchain: blockchainReducer(state.wallet.blockchain, action),
                        fees: feesReducer(state.wallet.fees, action),
                    },
                    notifications: notificationsReducer(state.notifications, action),
                };
            },
            preloadedState,
            services: () => ({
                analytics: mockAnalytics<AnalyticsSharedEvents>(),
                networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
                getIsWindowVisible: asGetter(() => true),
                getTradedAccountKeys: asGetter(() => []),
                getDebugSettings: asGetter(() => ({ showConnectLogs: false })),
            }),
        },
    ).services.store;

describe('Blockchain Actions', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('refreshes Solana staking accounts even when the epoch and wallet history have not changed', async () => {
        const account = mockSolanaStakingAccount('deactivated');
        const store = mockStore(getInitialState({ accounts: [account] }));
        testMocks.setTrezorConnectFixtures({
            success: true,
            payload: { ...account, misc: { ...account.misc, solStakingAccounts: [] } },
        });

        await store.dispatch(
            fetchAndUpdateAccountThunk({ accountKey: account.key, forceFullRefresh: true }),
        );

        expect(TrezorBlockchain.getAccountInfo).toHaveBeenCalledTimes(1);
        expect(TrezorBlockchain.getAccountInfo).toHaveBeenCalledWith(
            expect.objectContaining({ details: 'txs' }),
        );
        expect(store.getState().wallet.accounts[0]).toMatchObject({
            networkType: 'solana',
            misc: { solStakingAccounts: [] },
        });
    });

    fixtures.init.forEach(f => {
        it(`init: ${f.description}`, async () => {
            const store = mockStore(getInitialState(f.initialState as Args));
            await store.dispatch(initBlockchainThunk());
            expect(filterThunkActionTypes(store.getActions())).toMatchObject(f.actions);
            expect(TrezorBlockchain.setCustomBackend).toHaveBeenCalledTimes(
                f.blockchainSetCustomBackend,
            );
        });
    });

    it('init: registers the custom networks in the backends before preloading the fees', async () => {
        const definition = testMocks.getCustomEvmNetworkDefinition({ blockTimeSeconds: 2.5 });
        const initialState = getInitialState();
        const store = mockStore({
            ...initialState,
            wallet: {
                ...initialState.wallet,
                settings: {
                    ...initialState.wallet.settings,
                    enabledNetworks: [definition.symbol],
                    customEvmNetworks: [definition],
                },
            },
        });
        // Restored from storage before the backends start, so its fees are preloaded too.
        registerLegacyCustomEvmNetwork(definition);

        try {
            await store.dispatch(initBlockchainThunk());
        } finally {
            unregisterLegacyNetwork(definition.symbol);
        }

        expect(TrezorBlockchain.registerEvmNetwork).toHaveBeenCalledWith({
            symbol: definition.symbol,
            name: definition.name,
            rpcUrls: definition.rpcUrls,
            blockTimeSeconds: 2.5,
        });
        expect(TrezorBlockchain.estimateFeeLevels).toHaveBeenCalledWith(
            expect.objectContaining({ coin: definition.symbol }),
        );
        expect(
            jest.mocked(TrezorBlockchain.registerEvmNetwork).mock.invocationCallOrder[0],
        ).toBeLessThan(
            jest.mocked(TrezorBlockchain.estimateFeeLevels).mock.invocationCallOrder[0] ?? Infinity,
        );
    });

    it('init: dispatches the events of the backends', async () => {
        const store = mockStore(getInitialState());
        await store.dispatch(initBlockchainThunk());

        TrezorConnect.emitTestEvent(BLOCKCHAIN_EVENT, { type: BLOCKCHAIN.CONNECT });
        expect(store.getActions().at(-1)).toEqual({ type: BLOCKCHAIN.CONNECT });
    });

    fixtures.onConnect.forEach(f => {
        it(`onConnect: ${f.description}`, async () => {
            testMocks.setTrezorConnectFixtures(f.connect);
            const store = mockStore(getInitialState(f.initialState as Args));
            await store.dispatch(onBlockchainConnectThunk(f.symbol));
            expect(filterThunkActionTypes(store.getActions())).toMatchObject(f.actions);
            expect(TrezorBlockchain.estimateFeeLevels).toHaveBeenCalledTimes(
                f.blockchainEstimateFee,
            );
            expect(TrezorBlockchain.subscribe).toHaveBeenCalledTimes(f.blockchainSubscribe);
        });
    });

    fixtures.onDisconnect.forEach(f => {
        it(`onDisconnect: ${f.description}`, async () => {
            // The repo defaults to legacy fake timers; the async advance needs the modern ones.
            if (f.armsTimer) jest.useFakeTimers({ legacyFakeTimers: false });
            const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');

            try {
                const store = mockStore(getInitialState(f.initialState as Args));
                await store.dispatch(
                    onBlockchainDisconnectThunk({
                        // @ts-expect-error partial params
                        coin: { shortcut: f.symbol },
                        identity: f.identity,
                    }),
                );
                const actions = filterThunkActionTypes(store.getActions());
                expect(actions).toMatchObject(f.actions);

                if (f.keepsTimer) {
                    // The armed handle must be left alone — clearing it would kill the chain
                    // while the state still holds the stale handle.
                    expect(clearTimeoutSpy).not.toHaveBeenCalledWith(fixtures.MOCK_SYNC_TIMEOUT);
                }
                if (f.clearsTimer) {
                    expect(clearTimeoutSpy).toHaveBeenCalledWith(fixtures.MOCK_SYNC_TIMEOUT);
                }
                if (f.armsTimer) {
                    expect(blockchainActions.synced.match(actions[0])).toBe(true);
                    if (blockchainActions.synced.match(actions[0])) {
                        expect(actions[0].payload.timeout).toBeDefined();
                    }
                    // The armed timer must actually continue the chain, not just exist: firing
                    // it has to run syncAccountsWithBlockchainThunk, which re-arms via a second
                    // synced action.
                    await jest.advanceTimersByTimeAsync(DEFAULT_ACCOUNT_SYNC_INTERVAL);
                    const syncedActions = store
                        .getActions()
                        .filter(blockchainActions.synced.match)
                        .filter(a => a.payload.symbol === f.symbol);
                    expect(syncedActions.length).toBeGreaterThanOrEqual(2);
                }
            } finally {
                clearTimeoutSpy.mockRestore();
                if (f.armsTimer) jest.useRealTimers();
            }
        });
    });

    fixtures.onNotification.forEach(f => {
        it(`onNotification: ${f.description}`, async () => {
            // testMocks.setTrezorConnectFixtures(f.connect);
            const store = mockStore(getInitialState(f.initialState as Args));
            await store.dispatch(onBlockchainNotificationThunk(f.params as any));
            expect(filterThunkActionTypes(store.getActions())).toMatchObject(f.actions);
            expect(TrezorBlockchain.getAccountInfo).toHaveBeenCalledTimes(f.getAccountInfo);
        });
    });

    fixtures.onBlock.forEach(f => {
        it(`onBlock: ${f.description}`, async () => {
            // set fixtures in @trezor/connect
            if (Array.isArray(f.connect)) {
                testMocks.setTrezorConnectFixtures(
                    f.connect.map(payload => ({ success: true, payload })),
                );
            } else {
                testMocks.setTrezorConnectFixtures(
                    f.connect && { success: true, payload: f.connect },
                );
            }

            const store = mockStore(getInitialState(f.state as any));
            await store.dispatch(onBlockMinedThunk(f.block as any));
            const result = 'result' in f ? f.result : undefined;

            if (!result) {
                expect(filterThunkActionTypes(store.getActions()).length).toEqual(0);
            } else {
                const actions = filterThunkActionTypes(store.getActions()).filter(
                    a => a.type !== notificationsActions.addEvent.type,
                );
                expect(actions.length).toEqual(result.length);
                actions.forEach((action, index) => {
                    const expected = result[index];
                    if (!expected) throw new Error(`Missing expected result at index ${index}`);
                    expect(action.type).toEqual(expected);
                });
                const resultTxs = 'resultTxs' in f ? f.resultTxs : undefined;
                if (resultTxs) {
                    const txs = store.getState().wallet.transactions.transactions;
                    typedObjectKeys(txs).forEach(key => {
                        const resTxs = resultTxs[key as unknown as keyof typeof resultTxs]; // Todo: type fixtures
                        const keyTxs = txs[key] ?? [];
                        expect(keyTxs.length).toEqual(resTxs.length);
                        keyTxs.forEach((t, i) => {
                            const resTx = resTxs[i];
                            if (!resTx) throw new Error(`Missing expected tx at index ${i}`);
                            expect(t).toMatchObject(resTx);
                        });
                    });
                }
            }
        });
    });

    fixtures.customBackend.forEach(f => {
        it(`customBackend: ${f.description}`, async () => {
            const store = mockStore(getInitialState(f.initialState as any));
            await store.dispatch(setCustomBackendThunk(asNetworkSymbol(f.symbol)));
            expect(TrezorBlockchain.setCustomBackend).toHaveBeenCalledTimes(
                f.blockchainSetCustomBackend,
            );
        });
    });

    it('updateFeeInfo: just for coverage', async () => {
        const store = mockStore(
            getInitialState({
                blockchain: {
                    // @ts-expect-error partial params
                    btc: { blockHeight: 109 },
                },
                fees: {
                    [btcSymbol]: {
                        status: 'loaded',
                        data: {
                            minPriorityFee: 0,
                            minFee: 1,
                            maxFee: 100,
                            blockHeight: 100,
                            blockTime: 1,
                            levels: [
                                { label: 'high', feePerUnit: '40', blocks: 1 },
                                { label: 'normal', feePerUnit: '4', blocks: 1 },
                                { label: 'economy', feePerUnit: '1', blocks: 1 },
                            ],
                        },
                    },
                },
            }),
        );

        // preload fee info failed in connect
        testMocks.setTrezorConnectFixtures({ success: false });
        await store.dispatch(preloadFeeInfoThunk());
        expect(filterThunkActionTypes(store.getActions())).toMatchObject([{ payload: {} }]);
    });
});
