import { coinjoinReducer } from '@suite/coinjoin';
import { type DesktopDeviceRootState, prepareDesktopDeviceReducer } from '@suite/device';
import {
    NewContentIndicatorId,
    initialRunCompletedThunk,
    markNewContentIndicatorAsSeen,
    prepareFlagsReducer,
    selectIsNewContentIndicatorVisible,
    setNewContentIndicatorSeen,
} from '@suite/flags';
import { initialMetadataState, metadataReducer } from '@suite/metadata';
import { suiteSettingsInitialState } from '@suite/settings';
import { type DesktopSuiteSyncRootState, prepareSuiteSyncReducer } from '@suite/suite-sync';
import { deviceActions, selectDevices, selectDevicesCount } from '@suite-common/device';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { persistentDeviceDataInitialState } from '@suite-common/persistent-device-data';
import { asEncryptedHex } from '@suite-common/platform-encryption';
import { prepareReceiveReducer } from '@suite-common/receive';
import { setSuiteSyncOwner } from '@suite-common/suite-sync';
import { type WithSuiteSyncQuotaManagerState } from '@suite-common/suite-sync-quota-manager';
import { type SuiteSyncOwnerSerialized } from '@suite-common/suite-sync-storage';
import { type AcquiredDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    createTestCompositionRoot,
    testMocks,
    wireEnabledNetworksMock,
} from '@suite-common/test-utils';
import { prepareTradingReducer, tradingActions } from '@suite-common/trading';
import {
    type ChangeCoinVisibilityThunkState,
    blockchainInitialState,
    changeCoinVisibilityThunk,
    fetchAllTransactionsForAccountThunk,
    prepareAccountsReducer,
    prepareDiscoveryReducer,
    prepareEarnOnboardingReducer,
    prepareFiatRatesReducer,
    prepareSendFormReducer,
    prepareTransactionsReducer,
    prepareWalletSettingsReducer,
    selectBaseCurrency,
    transactionsActions,
    updateTxsFiatRatesThunk,
} from '@suite-common/wallet-core';
import * as discoveryActions from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getAccountIdentifier, getAccountTransactions } from '@suite-common/wallet-utils';
import { type StaticSessionId, asWalletDescriptor } from '@trezor/device-utils';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { storageLoad } from '#src/actions/suite/storageLifecycleActions';
import { prepareSuiteSyncQuotaManagerReducer } from '#src/actions/suiteSyncQuotaManager/suiteSyncQuotaManagerSlice';
import SETTINGS from '#src/config/suite/settings';
import {
    type StorageMiddlewareState,
    prepareStorageMiddleware,
} from '#src/middlewares/wallet/storageMiddleware';
import suiteReducer, { type SuiteRootState } from '#src/reducers/suite/suiteReducer';
import graphReducer from '#src/reducers/wallet/graphReducer';
import { type Db, type DbDep } from '#src/storage/Db';
import { createDb } from '#src/storage/createDb';
import { type PreloadStore, createPreloadStore } from '#src/support/suite/createPreloadStore';

import * as storageActions from './storageActions';
import {
    type ForgetDeviceThunkState,
    type RememberDeviceThunkState,
    type SaveMetadataSettingsThunkState,
    type SaveSuiteSettingsThunkState,
    type SaveWalletSettingsThunkState,
} from './storageActions';
import { createInMemoryDbMock } from '../../../mocks/createInMemoryDbMock';
import { mockExtraDependenciesForReducers } from '../../../mocks/mockExtraDependenciesForReducers';

const accountsReducer = prepareAccountsReducer(mockExtraDependenciesForReducers);
const discoveryReducer = prepareDiscoveryReducer({});
const earnOnboardingReducer = prepareEarnOnboardingReducer(mockExtraDependenciesForReducers);
const fiatRatesReducer = prepareFiatRatesReducer(mockExtraDependenciesForReducers);
const sendFormReducer = prepareSendFormReducer(mockExtraDependenciesForReducers);
const tradingReducer = prepareTradingReducer(mockExtraDependenciesForReducers);
const transactionsReducer = prepareTransactionsReducer(mockExtraDependenciesForReducers);
const walletSettingsReducer = prepareWalletSettingsReducer(mockExtraDependenciesForReducers);

const btcSymbol = asNetworkSymbol('btc');
const ltcSymbol = asNetworkSymbol('ltc');

const { getWalletTransaction } = testMocks;

const deviceReducer = prepareDesktopDeviceReducer({
    actionTypes: {
        setDeviceMetadata: mockActionType('setDeviceMetadata'),
        setDeviceMetadataPasswords: mockActionType('setDeviceMetadataPasswords'),
        storageLoad: storageLoad.type,
    },
    reducers: {
        setDeviceMetadataPasswordsReducer: mockReducer(),
        setDeviceMetadataReducer: mockReducer(),
        storageLoadDevices: (state, { payload }) => {
            state.devices = payload.devices;
        },
    },
});
const flagsReducer = prepareFlagsReducer({
    actionTypes: { storageLoad: storageLoad.type },
    reducers: { storageLoadFlags: mockExtraDependenciesForReducers.reducers.storageLoadFlags },
});
const quotaManagerSliceReducer = prepareSuiteSyncQuotaManagerReducer(undefined);
const suiteSyncReducer = prepareSuiteSyncReducer(undefined);
const receiveReducer = prepareReceiveReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadReceiveAccounts: mockReducer() },
});

// TODO: add method in suite-storage for deleting all stored data (done as a static method on SuiteDB), call it after each test
// TODO: test deleting device instances on parent device forget

const dev1 = mockSuiteDevice({
    state: { staticSessionId: '1stTestnetAddress@device_a_id:0' },
    path: '1',
    instance: 1,
    remember: true, // normally it would be set by SUITE.REMEMBER_DEVICE dispatched from modalActions.onRememberDevice()
});
const dev2 = mockSuiteDevice({
    state: { staticSessionId: '1stTestnetAddress@device_b_id:0' },
    path: '2',
    instance: 1,
    remember: true, // normally it would be set by SUITE.REMEMBER_DEVICE dispatched from modalActions.onRememberDevice()
});
const dev2Instance1 = mockSuiteDevice({
    state: { staticSessionId: '1stTestnetAddress@device_c_id:0' },
    path: '2',
    instance: 2,
    remember: true, // normally it would be set by SUITE.REMEMBER_DEVICE dispatched from modalActions.onRememberDevice()
});

const acc1 = mockWalletAccount({
    deviceState: dev1.state?.staticSessionId,
    symbol: btcSymbol,
    descriptor: asAccountDescriptor('desc1'),
});
const acc2 = mockWalletAccount({
    deviceState: dev2.state?.staticSessionId,
    symbol: btcSymbol,
    descriptor: asAccountDescriptor('desc2'),
});

const tx1 = getWalletTransaction({
    deviceState: dev1.state?.staticSessionId,
    txid: 'txid1',
    descriptor: asAccountDescriptor('desc1'),
    symbol: btcSymbol,
});
const tx2 = getWalletTransaction({
    deviceState: dev2.state?.staticSessionId,
    txid: 'txid2',
    descriptor: asAccountDescriptor('desc2'),
    symbol: btcSymbol,
});

const TRANSACTIONS_PER_PAGE = 3;

const getAccountTransaction = (account: Account, txid: string) =>
    getWalletTransaction({
        deviceState: account.deviceState,
        descriptor: account.descriptor,
        symbol: account.symbol,
        txid,
    });

// One page of fetchAllTransactionsForAccountThunk.
const getTransactionsPage = (account: Account, page: number) =>
    Array.from({ length: TRANSACTIONS_PER_PAGE }, (_, index) =>
        getAccountTransaction(account, `txid-page${page}-${index}`),
    );

// The storage middleware does not await its writes, and an account's save starts once its previous
// one settled, so wait until the spied db methods start no more writes.
const settleStorageWrites = async (...spies: jest.SpyInstance[]) => {
    const getWrites = () => spies.flatMap(spy => spy.mock.results.map(result => result.value));
    let writeCount: number;

    do {
        writeCount = getWrites().length;
        await Promise.all(getWrites());
        await new Promise(resolve => setTimeout(resolve, 0));
    } while (getWrites().length > writeCount);
};

// The tested thunks and the storage middleware declare the persisted slices; the sync slices are
// kept so that their reducers can apply the loaded storage.
type State = ChangeCoinVisibilityThunkState &
    DesktopDeviceRootState &
    DesktopSuiteSyncRootState &
    ForgetDeviceThunkState &
    RememberDeviceThunkState &
    SaveMetadataSettingsThunkState &
    SaveSuiteSettingsThunkState &
    SaveWalletSettingsThunkState &
    StorageMiddlewareState &
    SuiteRootState &
    WithSuiteSyncQuotaManagerState;

type PartialState = Omit<State, 'wallet'> & { wallet: Partial<State['wallet']> };

const getInitialState = (prevState?: Partial<PartialState>, action?: any): State => ({
    networks:
        prevState?.networks ?? mockNetworksState([asNetworkSymbol('btc'), asNetworkSymbol('ltc')]),
    persistentDeviceData: prevState?.persistentDeviceData ?? persistentDeviceDataInitialState,
    suite: suiteReducer(
        prevState ? prevState.suite : undefined,
        action || ({ type: 'foo' } as any),
    ),
    suiteSettings: prevState?.suiteSettings ?? suiteSettingsInitialState,
    flags: flagsReducer(
        prevState ? prevState.flags : undefined,
        action || ({ type: 'foo' } as any),
    ),
    metadata: metadataReducer(
        prevState ? prevState.metadata : initialMetadataState,
        action || ({ type: 'foo' } as any),
    ),
    suiteSync: suiteSyncReducer(
        prevState ? prevState.suiteSync : undefined,
        action || ({ type: 'foo' } as any),
    ),
    suiteSyncQuotaManager: quotaManagerSliceReducer(
        prevState ? prevState.suiteSyncQuotaManager : undefined,
        action || ({ type: 'foo' } as any),
    ),
    device: deviceReducer(
        prevState ? prevState.device : undefined,
        action || ({ type: 'foo' } as any),
    ),
    receive: receiveReducer(prevState?.receive, action || ({ type: 'foo' } as any)),
    wallet: {
        accounts: accountsReducer(prevState?.wallet?.accounts, action || ({ type: 'foo' } as any)),
        blockchain: prevState?.wallet?.blockchain ?? blockchainInitialState,
        coinjoin: coinjoinReducer(prevState?.wallet?.coinjoin, action || ({ type: 'foo' } as any)),
        settings: walletSettingsReducer(
            prevState?.wallet?.settings,
            action || ({ type: 'foo' } as any),
        ),
        discovery: discoveryReducer(
            prevState?.wallet?.discovery,
            action || ({ type: 'foo' } as any),
        ),
        send: sendFormReducer(prevState?.wallet?.send, action || ({ type: 'foo' } as any)),
        transactions: transactionsReducer(
            prevState?.wallet?.transactions,
            action || ({ type: 'foo' } as any),
        ),
        fiat: fiatRatesReducer(prevState?.wallet?.fiat, action || ({ type: 'foo' } as any)),
        graph: graphReducer(prevState?.wallet?.graph, action || ({ type: 'foo' } as any)),
        earnOnboarding: earnOnboardingReducer(
            prevState?.wallet?.earnOnboarding,
            action || ({ type: 'foo' } as any),
        ),
        trading: tradingReducer(prevState?.wallet?.trading, action || ({ type: 'foo' } as any)),
        formDrafts: {},
    },
});

const mockStore = (db: Db, preloadedState: State) =>
    createTestCompositionRoot<WithServices<DbDep>, State>({
        middleware: [prepareStorageMiddleware(() => ({ services: { db } }))],
        reducer: (state = preloadedState, action) => {
            const nextState = getInitialState(state, action);

            return {
                ...state,
                suite: nextState.suite,
                suiteSettings: nextState.suiteSettings,
                flags: nextState.flags,
                metadata: nextState.metadata,
                suiteSync: nextState.suiteSync,
                device: nextState.device,
                wallet: nextState.wallet,
            };
        },
        preloadedState,
        services: () => ({ db }),
    }).services.store;

const mockFetch = (data: any) =>
    jest.fn().mockImplementation(() =>
        Promise.resolve({
            ok: true,
            json: () => data,
        }),
    );

describe('Storage actions', () => {
    let db: Db;
    let preloadStore: PreloadStore;

    beforeAll(() => {
        // The in-memory DB starts empty, so every test runs the whole migration chain and logs each step.
        jest.spyOn(console, 'log').mockImplementation();
    });

    beforeEach(() => {
        db = createInMemoryDbMock({ dispatch: jest.fn(), reloadApp: jest.fn() });
        preloadStore = createPreloadStore({ db });
    });

    afterEach(async () => {
        await db.removeDatabase();
    });

    it('should store wallet settings in the db and update them automatically', async () => {
        const store = mockStore(db, getInitialState());

        // save wallet settings to the db
        await store.dispatch(storageActions.saveWalletSettingsThunk());
        // change local currency in the reducer, changes should be synced to the db via storageMiddleware
        await store.dispatch(discoveryActions.setBaseCurrency('czk'));
        const { settings } = store.getState().wallet;
        // TODO: Handle preloadStore returning undefined when IndexedDB is unavailable.
        store.dispatch((await preloadStore())!);

        // check if stored local currency is 'czk'
        expect(store.getState().wallet.settings.localCurrency).toEqual('czk');
        // compare stored settings object with one in the reducer
        expect(store.getState().wallet.settings).toEqual(settings);
    });

    it('should ignore stored enabled networks unknown to this build', async () => {
        const store = mockStore(db, getInitialState());
        await db.addItem(
            'walletSettings',
            {
                ...store.getState().wallet.settings,
                enabledNetworks: [
                    btcSymbol,
                    asNetworkSymbol('unknown-network'),
                    asNetworkSymbol('unknown-testnet'),
                ],
            },
            'wallet',
            true,
        );

        store.dispatch((await preloadStore())!);

        expect(store.getState().wallet.settings.enabledNetworks).toEqual([btcSymbol]);
    });

    it('should store suite settings in the db and update them automatically', async () => {
        const previousState = getInitialState();
        previousState.flags = { ...previousState.flags, seenNewContentIndicators: {} };
        const store = mockStore(db, previousState);
        const f = global.fetch;
        global.fetch = mockFetch({ TR_ID: 'Message' });
        await store.dispatch(storageActions.saveSuiteSettingsThunk());
        await store.dispatch(initialRunCompletedThunk({ isFreshDeviceSetup: true }));
        await store.dispatch(markNewContentIndicatorAsSeen(NewContentIndicatorId.Activity26_8));
        await store.dispatch(markNewContentIndicatorAsSeen(NewContentIndicatorId.Swap26_10));
        await store.dispatch(
            setNewContentIndicatorSeen({
                indicatorId: NewContentIndicatorId.Earn26_8,
                isSeen: true,
            }),
        );
        const reloadedStore = mockStore(db, getInitialState());
        reloadedStore.dispatch((await preloadStore())!);

        expect(reloadedStore.getState().flags.initialRun).toEqual(false);
        expect(reloadedStore.getState().flags.seenNewContentIndicators).toEqual({
            [NewContentIndicatorId.Activity26_8]: true,
            [NewContentIndicatorId.Earn26_8]: true,
            [NewContentIndicatorId.Swap26_10]: true,
        });
        global.fetch = f;
    });

    it('keeps historical indicators hidden on a fresh start and after a reload', async () => {
        const store = mockStore(db, getInitialState());
        store.dispatch((await preloadStore())!);
        await store.dispatch(storageActions.saveSuiteSettingsThunk());

        const reloadedStore = mockStore(db, getInitialState());
        reloadedStore.dispatch((await preloadStore())!);

        Object.values(NewContentIndicatorId).forEach(indicatorId => {
            expect(selectIsNewContentIndicatorVisible(indicatorId)(store.getState())).toBe(false);
            expect(selectIsNewContentIndicatorVisible(indicatorId)(reloadedStore.getState())).toBe(
                false,
            );
        });
    });

    it('preserves pending IDs missing from saved state through later reloads', async () => {
        const previousState = getInitialState();
        previousState.flags = {
            ...previousState.flags,
            seenNewContentIndicators: { [NewContentIndicatorId.Activity26_8]: true },
        };
        const store = mockStore(db, previousState);
        await store.dispatch(storageActions.saveSuiteSettingsThunk());

        const reloadedStore = mockStore(db, getInitialState());
        reloadedStore.dispatch((await preloadStore())!);

        expect(
            selectIsNewContentIndicatorVisible(NewContentIndicatorId.Activity26_8)(
                reloadedStore.getState(),
            ),
        ).toBe(false);
        expect(
            selectIsNewContentIndicatorVisible(NewContentIndicatorId.Earn26_8)(
                reloadedStore.getState(),
            ),
        ).toBe(true);

        await reloadedStore.dispatch(storageActions.saveSuiteSettingsThunk());
        const nextStore = mockStore(db, getInitialState());
        nextStore.dispatch((await preloadStore())!);
        expect(nextStore.getState().flags.seenNewContentIndicators).toEqual(
            previousState.flags.seenNewContentIndicators,
        );
    });

    it.each(['seenNewContentIndicators', 'flags'] as const)(
        'loads legacy settings without %s as an existing installation',
        async missingProperty => {
            const store = mockStore(db, getInitialState());
            await store.dispatch(storageActions.saveSuiteSettingsThunk());
            const savedSettings = (await db.getItemByPK('suiteSettings', 'suite'))!;

            // Model records written before these fields existed in the persisted schema.
            if (missingProperty === 'flags') {
                // @ts-expect-error: deleting a required property
                delete savedSettings.flags;
            } else {
                // @ts-expect-error: deleting a required property
                delete savedSettings.flags[missingProperty];
            }
            await db.addItem('suiteSettings', savedSettings, 'suite', true);

            const reloadedStore = mockStore(db, getInitialState());
            reloadedStore.dispatch((await preloadStore())!);
            expect(reloadedStore.getState().flags.seenNewContentIndicators).toEqual({});
        },
    );

    it('should store, override and remove send form', async () => {
        let store = mockStore(db, getInitialState());

        const accountKey = mockAccountKey({ descriptor: 'accountKey' });

        // @ts-expect-error partial params
        await storageActions.saveDraft({ db }, { address: 'a' }, accountKey);
        store.dispatch((await preloadStore())!);
        expect(store.getState().wallet.send.drafts).toEqual({ [accountKey]: { address: 'a' } });

        // @ts-expect-error partial params
        await storageActions.saveDraft({ db }, { address: 'b' }, accountKey);
        store.dispatch((await preloadStore())!);
        expect(store.getState().wallet.send.drafts).toEqual({ [accountKey]: { address: 'b' } });

        await storageActions.removeDraft({ db }, accountKey);
        store = mockStore(db, getInitialState());
        store.dispatch((await preloadStore())!);
        expect(store.getState().wallet.send.drafts).toEqual({});
    });

    it('should store remembered device', async () => {
        let store = mockStore(
            db,
            getInitialState({
                device: {
                    devices: [dev1, dev2, dev2Instance1],
                    buttonRequestsByPath: {},
                    isConnectionModalOpen: false,
                    defaultConnectionMode: 'cable',
                    lockCount: 0,
                },
                wallet: {
                    accounts: [acc1, acc2],
                    send: {
                        drafts: {
                            // @ts-expect-error partial params
                            'desc1-btc-state1': { address: 'A' },
                        },
                    },
                },
            }),
        );

        // add txs
        store.dispatch(transactionsActions.addTransaction({ transactions: [tx1], account: acc1 }));
        store.dispatch(transactionsActions.addTransaction({ transactions: [tx2], account: acc2 }));

        // remember devices
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));
        await store.dispatch(storageActions.rememberDeviceThunk(dev2));
        await store.dispatch(storageActions.rememberDeviceThunk(dev2Instance1));

        store.dispatch((await preloadStore())!);

        // stored devices
        const load1 = store.getState();
        const load1DevicesCount = selectDevicesCount(load1);
        expect(load1DevicesCount).toEqual(3);
        expect(load1.device.devices[0]).toEqual({ ...dev1, path: '' });

        // stored txs
        const acc1Txs = getAccountTransactions(acc1.key, load1.wallet.transactions.transactions);

        // stored drafts
        expect(load1.wallet.send.drafts).toEqual({
            'desc1-btc-state1': { address: 'A' },
        });

        expect(acc1Txs.length).toEqual(1);
        expect(acc1Txs[0]?.deviceState).toEqual(tx1.deviceState);
        // stored accounts
        expect(load1.wallet.accounts.length).toEqual(2);
        expect(load1.wallet.accounts[0]).toEqual(acc1);

        // stored device2
        expect(load1.device.devices[1]?.state).toEqual(dev2.state);
        // stored txs
        const acc2Txs = getAccountTransactions(acc2.key, load1.wallet.transactions.transactions);

        expect(acc2Txs.length).toEqual(1);
        expect(acc2Txs[0]?.deviceState).toEqual(tx2.deviceState);
        // stored 1 account
        expect(load1.wallet.accounts[1]).toEqual(acc2);

        // forget dev1
        await store.dispatch(storageActions.forgetDeviceThunk(dev1));
        store = mockStore(db, getInitialState());
        store.dispatch((await preloadStore())!);

        const load2 = store.getState();
        // device deleted, dev2 and dev2Instance1 should still be there
        const load2DevicesCount = selectDevicesCount(load2);
        expect(load2DevicesCount).toEqual(2);
        expect(load2.device.devices[0]).toEqual({ ...dev2, path: '' });

        // txs deleted
        const deletedAcc1Txs = getAccountTransactions(
            acc1.key,
            load2.wallet.transactions.transactions,
        );
        expect(deletedAcc1Txs.length).toEqual(0);
        // send form deleted
        expect(load2.wallet.send.drafts).toEqual({});
        // acc1 deleted
        expect(load2.wallet.accounts.length).toEqual(1);
        expect(load2.wallet.accounts[0]?.deviceState).toEqual(dev2.state?.staticSessionId);
        // forget device dev1 along with its instances
        await store.dispatch(storageActions.forgetDeviceThunk(dev2));
        await store.dispatch(storageActions.forgetDeviceThunk(dev2Instance1));
        store.dispatch((await preloadStore())!);
        expect(selectDevicesCount(store.getState())).toEqual(0);
    });

    it('should remove all txs for the acc', async () => {
        let store = mockStore(
            db,
            getInitialState({
                device: {
                    devices: [dev1, dev2],
                    buttonRequestsByPath: {},
                    isConnectionModalOpen: false,
                    defaultConnectionMode: 'cable',
                    lockCount: 0,
                },
                wallet: {
                    accounts: [acc1, acc2],
                },
            }),
        );

        // add txs
        store.dispatch(transactionsActions.addTransaction({ transactions: [tx1], account: acc1 }));
        store.dispatch(transactionsActions.addTransaction({ transactions: [tx2], account: acc2 }));

        // store in db
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));
        await store.dispatch(storageActions.rememberDeviceThunk(dev2));

        // remove txs for acc 1
        await storageActions.removeAccountTransactions({ db }, acc1);
        store = mockStore(db, getInitialState());
        store.dispatch((await preloadStore())!);

        const state = store.getState();

        // acc1 txs should be deleted
        const acc1Txs = getAccountTransactions(acc1.key, state.wallet.transactions.transactions);
        expect(acc1Txs.length).toEqual(0);

        // acc2 txs are still there
        const acc2Txs = getAccountTransactions(acc2.key, state.wallet.transactions.transactions);
        expect(acc2Txs.length).toEqual(1);
        await store.dispatch(storageActions.forgetDeviceThunk(dev1));
        await store.dispatch(storageActions.forgetDeviceThunk(dev2));
    });

    describe('transaction writes of a remembered device', () => {
        const getRememberedDeviceState = () =>
            getInitialState({
                device: {
                    devices: [dev1],
                    buttonRequestsByPath: {},
                    isConnectionModalOpen: false,
                    defaultConnectionMode: 'cable',
                    lockCount: 0,
                },
                wallet: {
                    accounts: [acc1],
                },
            });

        const addTransactionsPage = (store: ReturnType<typeof mockStore>, page: number) =>
            store.dispatch(
                transactionsActions.addTransaction({
                    transactions: getTransactionsPage(acc1, page),
                    account: acc1,
                    page,
                    perPage: TRANSACTIONS_PER_PAGE,
                }),
            );

        const getTransactionsPageRows = (page: number) =>
            getTransactionsPage(acc1, page).map((tx, index) => ({
                tx,
                order: (page - 1) * TRANSACTIONS_PER_PAGE + index,
            }));

        const getStoreTransactions = (store: ReturnType<typeof mockStore>) =>
            store.getState().wallet.transactions.transactions[acc1.key];

        // A reload keeps one row per `order`, so it can hide a stale row: compare the stored rows.
        const getStoredRows = async () => {
            const rows = await db.getItemsExtended('txs');
            const firstOrder = Math.min(0, ...rows.map(({ order }) => order));

            return rows.map(({ tx, order }) => `${tx.txid}@${order - firstOrder}`).sort();
        };

        const getStoreRows = (store: ReturnType<typeof mockStore>) => {
            const transactions: ReadonlyArray<WalletAccountTransaction | undefined> =
                getStoreTransactions(store) ?? [];

            return transactions.flatMap((tx, order) => (tx ? [`${tx.txid}@${order}`] : [])).sort();
        };

        const reloadTransactions = async () => {
            const reloadedStore = mockStore(db, getInitialState());
            reloadedStore.dispatch((await preloadStore())!);

            return getStoreTransactions(reloadedStore);
        };

        const addPendingTransaction = (store: ReturnType<typeof mockStore>, txid: string) =>
            store.dispatch(
                transactionsActions.addTransaction({
                    transactions: [getAccountTransaction(acc1, txid)],
                    account: acc1,
                }),
            );

        // Persists the account with two pages, as an earlier session would.
        const persistEarlierSession = async () => {
            const store = mockStore(db, getRememberedDeviceState());

            [1, 2].forEach(page => addTransactionsPage(store, page));
            await store.dispatch(storageActions.rememberDeviceThunk(dev1));
        };

        const startSuite = async () => {
            const store = mockStore(db, getInitialState());
            store.dispatch((await preloadStore())!);

            return store;
        };

        // jsdom has no BroadcastChannel: deliver to the other channels of the same name.
        const withOtherTab = async (run: (otherTabDb: Db) => Promise<void>) => {
            const channels = new Set<{
                name: string;
                onmessage: ((event: object) => void) | null;
            }>();
            class TestBroadcastChannel {
                onmessage: ((event: object) => void) | null = null;

                constructor(readonly name: string) {
                    channels.add(this);
                }

                postMessage(data: unknown) {
                    channels.forEach(channel => {
                        if (channel !== this && channel.name === this.name) {
                            setTimeout(() => channel.onmessage?.({ data }));
                        }
                    });
                }
            }
            const { BroadcastChannel: originalBroadcastChannel } = globalThis;
            globalThis.BroadcastChannel =
                TestBroadcastChannel as unknown as typeof BroadcastChannel;
            // The same database with its own cache, as in another tab.
            const otherTabDb = createDb({ dispatch: jest.fn(), reloadApp: jest.fn() });

            try {
                await run(otherTabDb);
            } finally {
                globalThis.BroadcastChannel = originalBroadcastChannel;
                otherTabDb.closeAfterTimeout(0);
                await new Promise(resolve => setTimeout(resolve, 0));
            }
        };

        it('writes each page of a history load once', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            [1, 2, 3].forEach(page => addTransactionsPage(store, page));
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

            // The first save replaces the account's rows, the next pages only put their own.
            expect(replaceItemsByIndexSpy).toHaveBeenCalledWith(
                'txs',
                'accountKey',
                [acc1.descriptor, acc1.symbol, acc1.deviceState],
                getTransactionsPageRows(1),
            );
            expect(updateItemsSpy.mock.calls).toEqual([
                ['txs', [], getTransactionsPageRows(2)],
                ['txs', [], getTransactionsPageRows(3)],
            ]);
            expect(await reloadTransactions()).toEqual(getStoreTransactions(store));
        });

        it('writes only the row of a prepended transaction', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            [1, 2].forEach(page => addTransactionsPage(store, page));
            addPendingTransaction(store, 'txid-pending');
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

            expect(updateItemsSpy).toHaveBeenLastCalledWith(
                'txs',
                [],
                [{ tx: getAccountTransaction(acc1, 'txid-pending'), order: -1 }],
            );
            expect(await reloadTransactions()).toEqual(getStoreTransactions(store));
        });

        it('persists a page fetched after a prepended transaction', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            addTransactionsPage(store, 1);
            addPendingTransaction(store, 'txid-pending');
            addTransactionsPage(store, 2);
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

            expect(await reloadTransactions()).toEqual(getStoreTransactions(store));
            expect(await getStoredRows()).toEqual(getStoreRows(store));
        });

        it('keeps the slots of an unfetched page once the prepended transactions left', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');
            const pendingTxids = ['txid-older-pending', 'txid-pending'];

            pendingTxids.forEach(txid => addPendingTransaction(store, txid));
            store.dispatch(
                transactionsActions.removeTransaction({
                    account: acc1,
                    txs: pendingTxids.map(txid => ({ txid })),
                }),
            );
            addTransactionsPage(store, 2);
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

            expect(await getStoredRows()).toEqual(getStoreRows(store));
        });

        it('keeps the other rows when a pending transaction is confirmed', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            [1, 2].forEach(page => addTransactionsPage(store, page));
            ['txid-older-pending', 'txid-pending'].forEach(txid =>
                addPendingTransaction(store, txid),
            );
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);
            updateItemsSpy.mockClear();

            // A sync removes the confirmed transaction and adds it back on top.
            store.dispatch(
                transactionsActions.removeTransaction({
                    account: acc1,
                    txs: [{ txid: 'txid-older-pending' }],
                }),
            );
            addPendingTransaction(store, 'txid-older-pending');
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

            expect(
                updateItemsSpy.mock.calls.map(([, deleted, put]) => [deleted.length, put.length]),
            )
                // The pending transaction above the removed one moves by a slot.
                .toEqual([
                    [1, 1],
                    [0, 1],
                ]);
            expect(await reloadTransactions()).toEqual(getStoreTransactions(store));
            expect(await getStoredRows()).toEqual(getStoreRows(store));
        });

        it('writes nothing after a restart when a refresh changed nothing', async () => {
            await persistEarlierSession();
            const store = await startSuite();
            const writeSpies = [
                jest.spyOn(db, 'replaceItemsByIndex'),
                jest.spyOn(db, 'updateItems'),
                jest.spyOn(db, 'removeItemByPK'),
            ];

            addTransactionsPage(store, 1);
            await settleStorageWrites(...writeSpies);

            writeSpies.forEach(spy => expect(spy).not.toHaveBeenCalled());
        });

        it('writes only the new transactions after a restart', async () => {
            await persistEarlierSession();
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            // The second restart starts from a negative `order`.
            for (const [txid, order] of [
                ['txid-new', -1],
                ['txid-newer', -2],
            ] as const) {
                const store = await startSuite();
                addPendingTransaction(store, txid);
                await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

                expect(updateItemsSpy).toHaveBeenLastCalledWith(
                    'txs',
                    [],
                    [{ tx: getAccountTransaction(acc1, txid), order }],
                );
                expect(await reloadTransactions()).toEqual(getStoreTransactions(store));
            }

            expect(replaceItemsByIndexSpy).not.toHaveBeenCalled();
        });

        it('replaces the rows after a restart when two of them claim one slot', async () => {
            await persistEarlierSession();
            await db.addItems('txs', [{ tx: getAccountTransaction(acc1, 'txid-stale'), order: 1 }]);
            const store = await startSuite();
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');

            addPendingTransaction(store, 'txid-new');
            await settleStorageWrites(replaceItemsByIndexSpy);

            expect(await getStoredRows()).toEqual(getStoreRows(store));
        });

        it('deletes the row of a removed transaction', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            [1, 2].forEach(page => addTransactionsPage(store, page));
            store.dispatch(
                transactionsActions.removeTransaction({
                    account: acc1,
                    txs: [{ txid: 'txid-page1-1' }],
                }),
            );
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

            const [, deleteQueries, rows] = updateItemsSpy.mock.lastCall!;
            expect(deleteQueries).toHaveLength(1);
            expect(rows).toHaveLength(2 * TRANSACTIONS_PER_PAGE - 2);
            expect(await reloadTransactions()).toEqual(getStoreTransactions(store));
            expect(await getStoredRows()).toEqual(getStoreRows(store));
        });

        it('deletes the row of a transaction pushed out of a refetched page', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            addTransactionsPage(store, 1);
            // A new transaction on top shifts page 1, so the reducer overwrites its slots and the
            // last transaction of the page is gone until page 2 is fetched.
            store.dispatch(
                transactionsActions.addTransaction({
                    transactions: [
                        getAccountTransaction(acc1, 'txid-incoming'),
                        ...getTransactionsPage(acc1, 1).slice(0, 2),
                    ],
                    account: acc1,
                    page: 1,
                    perPage: TRANSACTIONS_PER_PAGE,
                }),
            );
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

            const [, deleteQueries, rows] = updateItemsSpy.mock.lastCall!;
            expect(deleteQueries).toHaveLength(1);
            expect(rows).toHaveLength(TRANSACTIONS_PER_PAGE);
            expect(await reloadTransactions()).toEqual(getStoreTransactions(store));
        });

        it('persists a transaction replaced by RBF', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            addTransactionsPage(store, 1);
            store.dispatch(
                transactionsActions.replaceTransaction({
                    key: acc1.key,
                    txid: 'txid-page1-1',
                    tx: getAccountTransaction(acc1, 'txid-page1-1-replacement'),
                }),
            );
            await settleStorageWrites(replaceItemsByIndexSpy, updateItemsSpy);

            expect(await reloadTransactions()).toEqual(getStoreTransactions(store));
            expect(await getStoredRows()).toEqual(getStoreRows(store));
        });

        it('replaces the rows left from an earlier session on the first save', async () => {
            await db.addItems('txs', [{ tx: getAccountTransaction(acc1, 'txid-stale'), order: 0 }]);
            const store = mockStore(db, getRememberedDeviceState());
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');

            addTransactionsPage(store, 1);
            await settleStorageWrites(replaceItemsByIndexSpy);

            expect(await reloadTransactions()).toEqual(getTransactionsPage(acc1, 1));
        });

        it('writes the phishing list only when it changes', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const addItemSpy = jest.spyOn(db, 'addItem');
            const removeItemByPKSpy = jest.spyOn(db, 'removeItemByPK');
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');

            [1, 2].forEach(page => addTransactionsPage(store, page));
            store.dispatch(
                transactionsActions.markTransactionAsNotScam({
                    key: acc1.key,
                    txid: 'txid-page1-0',
                    isMarkedAsNotScam: true,
                }),
            );
            await settleStorageWrites(
                addItemSpy,
                removeItemByPKSpy,
                replaceItemsByIndexSpy,
                updateItemsSpy,
            );

            // The first save deletes the empty list, the second page leaves it alone and the mark
            // writes it without touching the transaction rows.
            expect(removeItemByPKSpy).toHaveBeenCalledTimes(1);
            expect(removeItemByPKSpy).toHaveBeenCalledWith('phishing', acc1.key);
            expect(addItemSpy).toHaveBeenCalledTimes(1);
            expect(addItemSpy).toHaveBeenCalledWith('phishing', ['txid-page1-0'], acc1.key, true);
            expect(updateItemsSpy).toHaveBeenCalledTimes(1);
        });

        it('writes the transactions again after the account transactions were reset', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const removeItemByIndexSpy = jest.spyOn(db, 'removeItemByIndex');
            const replaceItemsByIndexSpy = jest.spyOn(db, 'replaceItemsByIndex');
            const updateItemsSpy = jest.spyOn(db, 'updateItems');
            const addPage = transactionsActions.addTransaction({
                transactions: getTransactionsPage(acc1, 1),
                account: acc1,
                page: 1,
                perPage: TRANSACTIONS_PER_PAGE,
            });

            // The same transaction objects come back after the reset, as from a rescan.
            store.dispatch(addPage);
            store.dispatch(transactionsActions.resetTransaction({ account: acc1 }));
            store.dispatch(addPage);
            await settleStorageWrites(removeItemByIndexSpy, replaceItemsByIndexSpy, updateItemsSpy);

            expect(await reloadTransactions()).toEqual(getTransactionsPage(acc1, 1));
        });

        it('puts the historic rates row without deleting it first', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const addItemSpy = jest.spyOn(db, 'addItem');
            const removeItemByPKSpy = jest.spyOn(db, 'removeItemByPK');

            store.dispatch(
                updateTxsFiatRatesThunk.fulfilled({ account: acc1, rates: [] }, 'requestId', {
                    accountKey: acc1.key,
                    txs: [],
                    baseCurrencyCode: selectBaseCurrency(store.getState()),
                }),
            );
            await settleStorageWrites(addItemSpy, removeItemByPKSpy);

            expect(addItemSpy).toHaveBeenCalledWith('historicRates', {}, acc1.key, true);
            expect(removeItemByPKSpy).not.toHaveBeenCalled();
        });

        it('saves the historic rates once a history load settles', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const addItemSpy = jest.spyOn(db, 'addItem');
            const loadArg = { accountKey: acc1.key };
            const ratesFulfilled = updateTxsFiatRatesThunk.fulfilled(
                { account: acc1, rates: [] },
                'requestId',
                {
                    accountKey: acc1.key,
                    txs: [],
                    baseCurrencyCode: selectBaseCurrency(store.getState()),
                },
            );

            store.dispatch(fetchAllTransactionsForAccountThunk.pending('loadId', loadArg));
            [1, 2].forEach(() => store.dispatch(ratesFulfilled));
            store.dispatch(fetchAllTransactionsForAccountThunk.fulfilled([], 'loadId', loadArg));
            await settleStorageWrites(addItemSpy);

            expect(addItemSpy.mock.calls).toEqual([['historicRates', {}, acc1.key, true]]);
        });

        it('replaces the rows after a failed save, also in the save queued behind it', async () => {
            // Without a remembered device, only the saves below write.
            const store = mockStore(db, getInitialState({ wallet: { accounts: [acc1] } }));
            const saveTransactions = () =>
                store.dispatch(storageActions.saveAccountTransactionsThunk(acc1));

            addTransactionsPage(store, 1);
            await saveTransactions();
            jest.spyOn(db, 'updateItems').mockRejectedValueOnce(new Error('Transaction aborted'));
            // In the same tick, as fetchAndUpdateAccountThunk dispatches them.
            store.dispatch(
                transactionsActions.removeTransaction({
                    account: acc1,
                    txs: [{ txid: 'txid-page1-1' }],
                }),
            );
            const failedSave = saveTransactions();
            store.dispatch(
                transactionsActions.addTransaction({
                    transactions: [getAccountTransaction(acc1, 'txid-new')],
                    account: acc1,
                }),
            );
            const queuedSave = saveTransactions();

            await expect(failedSave).rejects.toThrow('Transaction aborted');
            await queuedSave;

            expect(await getStoredRows()).toEqual(getStoreRows(store));
        });

        it('replaces the rows after the connection was dropped', async () => {
            const store = mockStore(db, getRememberedDeviceState());
            const writeSpies = [
                jest.spyOn(db, 'replaceItemsByIndex'),
                jest.spyOn(db, 'updateItems'),
                jest.spyOn(db, 'addItem'),
            ];

            addTransactionsPage(store, 1);
            store.dispatch(
                transactionsActions.markTransactionAsNotScam({
                    key: acc1.key,
                    txid: 'txid-page1-0',
                    isMarkedAsNotScam: true,
                }),
            );
            await settleStorageWrites(...writeSpies);
            // As when the browser cleared the site data: the next call creates a new database.
            await db.removeDatabase();
            addTransactionsPage(store, 2);
            await settleStorageWrites(...writeSpies);

            expect(await getStoredRows()).toEqual(getStoreRows(store));
            expect(await db.getItemByPK('phishing', acc1.key)).toEqual(['txid-page1-0']);
        });

        it('replaces the rows after another tab wrote the database', () =>
            withOtherTab(async otherTabDb => {
                const store = mockStore(db, getRememberedDeviceState());
                const otherTabStore = mockStore(otherTabDb, getRememberedDeviceState());
                const writeSpies = [db, otherTabDb].flatMap(tabDb => [
                    jest.spyOn(tabDb, 'replaceItemsByIndex'),
                    jest.spyOn(tabDb, 'updateItems'),
                ]);

                addTransactionsPage(store, 1);
                await settleStorageWrites(...writeSpies);
                addTransactionsPage(otherTabStore, 1);
                await settleStorageWrites(...writeSpies);
                addTransactionsPage(store, 2);
                await settleStorageWrites(...writeSpies);
                addPendingTransaction(otherTabStore, 'txid-new');
                await settleStorageWrites(...writeSpies);

                expect(await getStoredRows()).toEqual(getStoreRows(otherTabStore));
            }));

        it('replaces the rows after another tab removed them', () =>
            withOtherTab(async otherTabDb => {
                await persistEarlierSession();
                const store = await startSuite();
                const writeSpies = [
                    jest.spyOn(db, 'replaceItemsByIndex'),
                    jest.spyOn(db, 'updateItems'),
                ];

                await storageActions.removeAccountTransactions({ db: otherTabDb }, acc1);
                await settleStorageWrites();
                addPendingTransaction(store, 'txid-new');
                await settleStorageWrites(...writeSpies);

                expect(await getStoredRows()).toEqual(getStoreRows(store));
            }));

        it('replaces the rows when another tab wrote the database during startup', () =>
            withOtherTab(async otherTabDb => {
                await persistEarlierSession();
                const otherTabStore = mockStore(otherTabDb, getRememberedDeviceState());
                const { getItemByPK } = db;
                const writeSpies = [db, otherTabDb].flatMap(tabDb => [
                    jest.spyOn(tabDb, 'replaceItemsByIndex'),
                    jest.spyOn(tabDb, 'updateItems'),
                ]);
                // The other tab writes once the rows are read, before the rest of the state is.
                jest.spyOn(db, 'getItemByPK').mockImplementation(async (...args) => {
                    const item = await getItemByPK(...args);
                    if (args[0] === 'referAFriend') {
                        await db.getItemsExtended('txs');
                        addTransactionsPage(otherTabStore, 3);
                        await settleStorageWrites(...writeSpies);
                    }

                    return item;
                });

                const store = await startSuite();
                addPendingTransaction(store, 'txid-new');
                await settleStorageWrites(...writeSpies);

                expect(await getStoredRows()).toEqual(getStoreRows(store));
            }));
    });

    it('should ignore stored accounts of networks unknown to this build', async () => {
        const unknownNetworkAccounts = ['unknown-network', 'unknown-testnet'].map(symbol => ({
            ...acc1,
            symbol: asNetworkSymbol(symbol),
        }));
        await db.addItems('accounts', [acc1, ...unknownNetworkAccounts], true);

        const store = mockStore(db, getInitialState());
        store.dispatch((await preloadStore())!);

        expect(store.getState().wallet.accounts).toEqual([acc1]);
    });

    it('should update device settings in the db', async () => {
        // device needs to be connected otherwise devices reducer doesn't update the device
        const dev1Connected = { ...dev1, connected: true } as const;
        const store = mockStore(
            db,
            getInitialState({
                device: {
                    devices: [dev1Connected],
                    buttonRequestsByPath: {},
                    isConnectionModalOpen: false,
                    defaultConnectionMode: 'cable',
                    lockCount: 0,
                },
                wallet: {
                    accounts: [acc1],
                },
            }),
        );

        // store device in db
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));

        // Change device label inside a reducer. This is a plain action, and storageMiddleware updates the db.
        await store.dispatch(
            deviceActions.updateSelectedDevice({
                ...(dev1Connected as AcquiredDevice),
                label: 'New Label',
            }),
        );

        // Hack - because the db operation is done in a middleware, it is not awaitable via dispatch
        await new Promise(resolve => setTimeout(resolve, 100));
        store.dispatch((await preloadStore())!);
        expect(selectDevices(store.getState())[0]?.label).toBe('New Label');
    });

    it('should store graph data with the device and remove it on ACCOUNT.REMOVE (triggered by disabling the coin)', async () => {
        const accLtc = mockWalletAccount({
            deviceState: dev1.state!.staticSessionId!,
            symbol: asNetworkSymbol('ltc'),
            descriptor: asAccountDescriptor('desc2'),
        });

        const store = mockStore(
            db,
            getInitialState({
                device: {
                    devices: [dev1],
                    buttonRequestsByPath: {},
                    isConnectionModalOpen: false,
                    defaultConnectionMode: 'cable',
                    lockCount: 0,
                },
                wallet: {
                    accounts: [acc1, accLtc],
                    graph: {
                        data: [
                            {
                                account: getAccountIdentifier(acc1),
                                error: false,
                                isLoading: false,
                                data: [],
                            },
                            {
                                account: getAccountIdentifier(accLtc),
                                error: false,
                                isLoading: false,
                                data: [],
                            },
                        ],
                        selectedRange: SETTINGS.DEFAULT_GRAPH_RANGE,
                        error: null,
                        isLoading: false,
                    },
                },
            }),
        );
        // store device in db
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));

        // verify that graph data are stored
        store.dispatch((await preloadStore())!);
        expect(store.getState().wallet.graph.data.length).toBe(2);

        // changeCoinVisibility awaits updateConnectSettings; mock it as a no-op success.
        wireEnabledNetworksMock();
        // disable btc network, enable ltc, triggering ACCOUNT.REMOVE
        await store.dispatch(
            changeCoinVisibilityThunk({ symbol: ltcSymbol, shouldBeVisible: true }),
        );
        await store.dispatch(
            changeCoinVisibilityThunk({ symbol: btcSymbol, shouldBeVisible: false }),
        );

        // verify that graph data for acc1 were removed
        store.dispatch((await preloadStore())!);
        expect(store.getState().wallet.graph.data.length).toBe(1);
        expect(store.getState().wallet.graph.data[0]?.account.symbol).toBe('ltc');
    });

    it('should store SuiteSyncOwner on setSuiteSyncOwner and remove it on forgetDevice', async () => {
        const owner = asEncryptedHex<SuiteSyncOwnerSerialized>('owner-key');
        const deviceStaticId = dev1.state!.staticSessionId!;
        const store = mockStore(db, getInitialState());

        store.dispatch(
            setSuiteSyncOwner({
                deviceStaticId,
                owner,
            }),
        );

        await new Promise(resolve => setTimeout(resolve, 100));

        expect(await db.getItemByPK('suiteSyncOwners', deviceStaticId)).toEqual('owner-key');

        await store.dispatch(storageActions.forgetDeviceThunk(dev1));

        expect(await db.getItemByPK('suiteSyncOwners', deviceStaticId)).toBeUndefined();
    });

    it('should load the trade API install salt created by the database migration', async () => {
        const store = mockStore(db, getInitialState());
        store.dispatch((await preloadStore())!);
        const reloadedStore = mockStore(db, getInitialState());
        reloadedStore.dispatch((await preloadStore())!);

        const { tradeApiInstallSalt } = store.getState().wallet.trading;
        expect(tradeApiInstallSalt).toMatch(/^[0-9a-f]{64}$/);
        expect(reloadedStore.getState().wallet.trading.tradeApiInstallSalt).toBe(
            tradeApiInstallSalt,
        );
    });

    it('should keep the stored API key of a trade when it is saved again without it', async () => {
        const store = mockStore(db, getInitialState());
        const trade = {
            tradeType: 'buy' as const,
            date: '2026-10-30',
            key: 'tradeKey',
            data: { paymentId: 'tradeKey', status: 'LOGIN_REQUEST' as const },
            selectedAccountKey: undefined,
            receiveAccountKey: undefined,
        };

        store.dispatch(tradingActions.saveTrade({ ...trade, apiKey: 'trade-api-key' }));
        store.dispatch(
            tradingActions.saveTrade({
                ...trade,
                data: { ...trade.data, status: 'SUBMITTED' as const },
            }),
        );

        await new Promise(resolve => setTimeout(resolve, 100));

        const reloadedStore = mockStore(db, getInitialState());
        reloadedStore.dispatch((await preloadStore())!);
        expect(reloadedStore.getState().wallet.trading.trades).toEqual([
            {
                ...trade,
                data: { ...trade.data, status: 'SUBMITTED' as const },
                apiKey: 'trade-api-key',
            },
        ]);
    });

    it('should remove legacy labels migration flag on forgetDevice', async () => {
        const forgottenDeviceStaticSessionId: StaticSessionId = 'forgotten-wallet@device_a_id:0';
        const forgottenWalletDescriptor = asWalletDescriptor('forgotten-wallet');
        const keptWalletDescriptor = asWalletDescriptor('kept-wallet');

        const forgottenDevice = mockSuiteDevice({
            state: { staticSessionId: forgottenDeviceStaticSessionId },
            remember: true,
        });

        let store = mockStore(
            db,
            getInitialState({
                metadata: {
                    ...initialMetadataState,
                    hasLegacyLabelsMigrated: {
                        [forgottenWalletDescriptor]: true,
                        [keptWalletDescriptor]: true,
                    },
                    error: {
                        [forgottenDeviceStaticSessionId]: true,
                        'other-device': true,
                    },
                },
            }),
        );

        await store.dispatch(storageActions.saveMetadataSettingsThunk());
        await store.dispatch(storageActions.forgetDeviceThunk(forgottenDevice));

        store = mockStore(db, getInitialState());
        store.dispatch((await preloadStore())!);

        expect(store.getState().metadata.hasLegacyLabelsMigrated).toEqual({
            [keptWalletDescriptor]: true,
        });
        expect(store.getState().metadata.error).toEqual({
            'other-device': true,
        });
    });
});
