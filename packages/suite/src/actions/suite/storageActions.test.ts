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
    prepareAccountsReducer,
    prepareDiscoveryReducer,
    prepareEarnOnboardingReducer,
    prepareFiatRatesReducer,
    prepareSendFormReducer,
    prepareTransactionsReducer,
    prepareWalletSettingsReducer,
    transactionsActions,
} from '@suite-common/wallet-core';
import * as discoveryActions from '@suite-common/wallet-core';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getAccountIdentifier, getAccountTransactions } from '@suite-common/wallet-utils';
import { type StaticSessionId, asWalletDescriptor } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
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
import {
    accountFoldersReducer,
    dismissAccountFoldersTipThunk,
    moveAccountThunk,
    removeFolderThunk,
    saveFolderThunk,
    selectAccountFolders,
    selectAccountFoldersTipSeen,
    selectAccountsForShortcuts,
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
    setAccountSortThunk,
} from '#src/reducers/wallet/accountFolders';
import graphReducer from '#src/reducers/wallet/graphReducer';
import { type Db, type DbDep } from '#src/storage/Db';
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
        accountFolders: accountFoldersReducer(
            prevState?.wallet?.accountFolders,
            action ?? { type: 'init' },
        ),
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

    it('keeps folders local to the remembered wallet and drops them on forget', async () => {
        const temporaryDevice = { ...dev2, remember: false };
        const state = getInitialState({ wallet: { accounts: [acc1, acc2] } });
        state.device = { ...state.device, devices: [dev1, temporaryDevice], selectedDevice: dev1 };
        const store = mockStore(db, state);
        store.dispatch(discoveryActions.changeNetworks([btcSymbol], [btcSymbol]));
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));

        const folder = {
            id: 'savings',
            name: 'Savings',
            icon: '🍆' as const,
            accountKeys: [acc1.key],
        };
        await store.dispatch(saveFolderThunk(folder));
        expect(selectAccountFoldersTipSeen(store.getState())).toBe(false);
        await store.dispatch(dismissAccountFoldersTipThunk());
        store.dispatch(deviceActions.selectDevice(temporaryDevice));
        expect(selectAccountFolders(store.getState())).toEqual([]);
        expect(selectAccountFoldersTipSeen(store.getState())).toBe(false);
        await store.dispatch(dismissAccountFoldersTipThunk());
        expect(selectAccountFoldersTipSeen(store.getState())).toBe(true);

        // Queue the reload after the pending account transactions.
        await db.getItemsExtended('accounts');
        const reloaded = mockStore(db, getInitialState());
        reloaded.dispatch((await preloadStore())!);
        expect(selectDevicesCount(reloaded.getState())).toBe(1);
        expect(selectDevices(reloaded.getState())[0]).not.toHaveProperty('accountFolders');
        reloaded.dispatch(deviceActions.selectDevice(temporaryDevice));
        expect(selectAccountFoldersTipSeen(reloaded.getState())).toBe(false);
        reloaded.dispatch(deviceActions.selectDevice(dev1));
        expect(selectAccountFolders(reloaded.getState())).toEqual([folder]);
        expect(selectAccountFoldersTipSeen(reloaded.getState())).toBe(true);

        reloaded.dispatch(
            deviceActions.updateSelectedDevice({ ...(dev1 as AcquiredDevice), label: 'Updated' }),
        );
        await db.getItemsExtended('accounts');
        reloaded.dispatch((await preloadStore())!);
        expect(selectDevices(reloaded.getState())[0]?.label).toBe('Updated');
        expect(selectAccountFolders(reloaded.getState())).toEqual([folder]);

        await reloaded.dispatch(removeFolderThunk({ folderId: folder.id }));
        expect(selectLooseAccountKeys(reloaded.getState())).toEqual([acc1.key]);
        reloaded.dispatch(deviceActions.forgetDevice({ device: dev1 }));
        await db.getItemsExtended('accounts');
        expect(reloaded.getState().wallet.accountFolders).toEqual({});
        expect(await db.getItemsExtended('devices')).toEqual([]);
    });

    it('does not remember a wallet again when it opts out during a folder save', async () => {
        const state = getInitialState({ wallet: { accounts: [acc1] } });
        state.device = { ...state.device, devices: [dev1], selectedDevice: dev1 };
        const store = mockStore(db, state);
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));

        await store.dispatch(dismissAccountFoldersTipThunk());
        store.dispatch(deviceActions.setRememberDevice({ device: dev1, remember: false }));

        await db.getItemsExtended('accounts');
        expect(selectAccountFoldersTipSeen(store.getState())).toBe(true);
        expect(await db.getItemsExtended('devices')).toEqual([]);
    });

    it('keeps Bitcoin account types separate when a discovery retry replaces a failed account', async () => {
        const taproot = mockWalletAccount({
            deviceState: acc1.deviceState,
            symbol: btcSymbol,
            accountType: 'taproot',
            descriptor: asAccountDescriptor('taproot'),
        });
        const failed = mockWalletAccount(
            {
                deviceState: acc1.deviceState,
                symbol: btcSymbol,
                descriptor: asAccountDescriptor('failed:0:btc:normal'),
            },
            undefined,
            { failed: true, error: 'Offline' },
        );
        const state = getInitialState({ wallet: { accounts: [failed, taproot] } });
        state.device = { ...state.device, devices: [dev1], selectedDevice: dev1 };
        const store = mockStore(db, state);
        store.dispatch(discoveryActions.changeNetworks([btcSymbol], [btcSymbol]));
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));
        const folder = { id: 'savings', name: 'Savings', accountKeys: [failed.key] };
        await store.dispatch(saveFolderThunk(folder));

        await db.getItemsExtended('accounts');
        const restored = mockStore(db, getInitialState());
        restored.dispatch((await preloadStore())!);
        restored.dispatch(deviceActions.selectDevice(dev1));
        const current = restored.getState();
        const recovered = { ...current, wallet: { ...current.wallet, accounts: [taproot, acc1] } };
        expect(selectAccountFolders(recovered)).toEqual([{ ...folder, accountKeys: [acc1.key] }]);
        expect(selectLooseAccountKeys(recovered)).toEqual([taproot.key]);
        expect(selectAccountsForShortcuts(recovered)).toEqual([acc1, taproot]);
    });

    it('keeps hidden accounts in the wallet, outside folders, until restored', async () => {
        const state = getInitialState({ wallet: { accounts: [acc1] } });
        state.device = { ...state.device, devices: [dev1], selectedDevice: dev1 };
        const store = mockStore(db, state);
        store.dispatch(discoveryActions.changeNetworks([btcSymbol], [btcSymbol]));
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));
        const folder = { id: 'savings', name: 'Savings', accountKeys: [acc1.key] };
        await store.dispatch(saveFolderThunk(folder));
        await store.dispatch(moveAccountThunk({ accountKey: acc1.key, isHidden: true }));
        await db.getItemsExtended('accounts');
        store.dispatch((await preloadStore())!);

        expect(selectHiddenAccountKeys(store.getState())).toEqual([acc1.key]);
        expect(selectAccountsForShortcuts(store.getState())).toEqual([]);
        expect(selectLooseAccountKeys(store.getState())).toEqual([]);
        expect(selectAccountFolders(store.getState())).toEqual([{ ...folder, accountKeys: [] }]);
        expect(store.getState().wallet.accounts).toEqual([
            expect.objectContaining({ key: acc1.key, visible: acc1.visible }),
        ]);

        await store.dispatch(moveAccountThunk({ accountKey: acc1.key }));
        expect(selectHiddenAccountKeys(store.getState())).toEqual([]);
        expect(selectLooseAccountKeys(store.getState())).toEqual([acc1.key]);
        expect(selectAccountFolders(store.getState())).toEqual([{ ...folder, accountKeys: [] }]);
    });

    it.each([
        { from: 'Hidden', to: 'loose', status: 'missing' },
        { from: 'Hidden', to: 'loose', status: 'offline' },
        { from: 'Savings', to: 'loose', status: 'offline' },
        { from: 'Savings', to: 'Travel', status: 'missing' },
        { from: 'Savings', to: 'Travel', status: 'offline' },
    ])(
        'keeps the EVM address moved from $from to $to after network recovery ($status)',
        async ({ from, to, status }) => {
            const eth = asNetworkSymbol('eth');
            const base = asNetworkSymbol('base');
            const networks = [eth, base, btcSymbol];
            const { deviceState } = acc1;
            const descriptor = asAccountDescriptor('first');
            const ethereum = mockWalletAccount({ deviceState, symbol: eth, descriptor });
            const onBase = mockWalletAccount({ deviceState, symbol: base, descriptor });
            const failed = mockWalletAccount(
                {
                    deviceState,
                    symbol: base,
                    descriptor: asAccountDescriptor('failed:0:base:normal'),
                },
                undefined,
                { failed: true, error: 'Offline' },
            );
            const previous = networks.map(symbol => ({
                symbol,
                accountType: 'normal' as const,
                index: 0,
            }));
            const state = getInitialState({
                networks: mockNetworksState(networks),
                wallet: {
                    accounts: status === 'missing' ? [ethereum] : [ethereum, failed],
                    accountFolders: {
                        [deviceState]: {
                            folders: [
                                {
                                    id: 'savings',
                                    name: 'Savings',
                                    accounts: from === 'Savings' ? previous : [],
                                },
                                { id: 'travel', name: 'Travel', accounts: [] },
                            ],
                            looseAccounts: [],
                            hiddenAccounts: from === 'Hidden' ? previous : [],
                            tipSeen: true,
                        },
                    },
                },
            });
            state.device = { ...state.device, devices: [dev1], selectedDevice: dev1 };
            const store = mockStore(db, state);
            store.dispatch(discoveryActions.changeNetworks(networks, networks));
            await store.dispatch(storageActions.rememberDeviceThunk(dev1));
            const hidden = selectHiddenAccountKeys(store.getState());
            const folders = selectAccountFolders(store.getState());
            expect(from === 'Hidden' ? hidden : folders[0]?.accountKeys).toContain(ethereum.key);
            await store.dispatch(
                moveAccountThunk({
                    accountKey: ethereum.key,
                    folderId: to === 'Travel' ? 'travel' : undefined,
                }),
            );

            await db.getItemsExtended('accounts');
            store.dispatch((await preloadStore())!);
            const current = store.getState();
            const recovered = {
                ...current,
                wallet: { ...current.wallet, accounts: [ethereum, onBase, acc1] },
            };
            expect(selectHiddenAccountKeys(recovered)).toEqual(from === 'Hidden' ? [acc1.key] : []);
            expect(selectAccountFolders(recovered).map(folder => folder.accountKeys)).toEqual([
                from === 'Savings' ? [acc1.key] : [],
                to === 'Travel' ? [ethereum.key] : [],
            ]);
            expect(selectLooseAccountKeys(recovered)).toEqual(to === 'loose' ? [ethereum.key] : []);

            // Either network may finish discovery first when the wallet is reopened.
            const baseOnly = { ...current, wallet: { ...current.wallet, accounts: [onBase] } };
            expect(selectAccountFolders(baseOnly)[1]?.accountKeys).toEqual(
                to === 'Travel' ? [onBase.key] : [],
            );
            expect(selectLooseAccountKeys(baseOnly)).toEqual(to === 'loose' ? [onBase.key] : []);
        },
    );

    it('keeps the custom order when editing a folder by network and reloading the wallet', async () => {
        const litecoin = mockWalletAccount({ deviceState: acc1.deviceState, symbol: ltcSymbol });
        const bitcoin2 = mockWalletAccount({
            deviceState: acc1.deviceState,
            symbol: btcSymbol,
            index: 1,
            descriptor: asAccountDescriptor('second'),
        });
        const taproot = mockWalletAccount({
            deviceState: acc1.deviceState,
            symbol: btcSymbol,
            accountType: 'taproot',
            descriptor: asAccountDescriptor('taproot'),
        });
        const state = getInitialState({
            wallet: { accounts: [litecoin, bitcoin2, taproot, acc1] },
        });
        state.device = { ...state.device, devices: [dev1], selectedDevice: dev1 };
        const store = mockStore(db, state);
        const networks = [btcSymbol, ltcSymbol];
        store.dispatch(discoveryActions.changeNetworks(networks, networks));
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));

        const folder = {
            id: 'one',
            name: 'Savings',
            accountKeys: [litecoin.key, bitcoin2.key, acc1.key],
        };
        await store.dispatch(saveFolderThunk(folder));
        await store.dispatch(setAccountSortThunk({ folderId: folder.id, sort: 'network' }));

        const sortedKeys = [acc1.key, bitcoin2.key, litecoin.key];
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual(sortedKeys);
        await store.dispatch(
            saveFolderThunk({
                ...folder,
                name: 'Family',
                sort: 'network',
                accountKeys: [...sortedKeys, taproot.key],
            }),
        );
        await db.getItemsExtended('accounts');
        store.dispatch((await preloadStore())!);
        const restored = selectAccountFolders(store.getState());
        expect(restored[0]?.accountKeys).toEqual([
            acc1.key,
            taproot.key,
            bitcoin2.key,
            litecoin.key,
        ]);

        await store.dispatch(setAccountSortThunk({ folderId: folder.id, sort: 'custom' }));
        expect(selectAccountsForShortcuts(store.getState()).map(account => account.key)).toEqual([
            ...folder.accountKeys,
            taproot.key,
        ]);

        // Dropping between rows starts from the order on screen and switches to custom.
        await store.dispatch(setAccountSortThunk({ folderId: folder.id, sort: 'network' }));
        await store.dispatch(
            moveAccountThunk({ accountKey: litecoin.key, folderId: folder.id, index: 1 }),
        );
        expect(selectAccountFolders(store.getState())[0]).toMatchObject({
            sort: 'custom',
            accountKeys: [acc1.key, litecoin.key, taproot.key, bitcoin2.key],
        });
    });

    it('preserves assignments on a temporarily disabled network and lists each account once', async () => {
        const litecoin = mockWalletAccount({ deviceState: acc1.deviceState, symbol: ltcSymbol });
        const state = getInitialState({ wallet: { accounts: [acc1, litecoin] } });
        state.device = { ...state.device, devices: [dev1], selectedDevice: dev1 };
        const store = mockStore(db, state);
        await store.dispatch(storageActions.rememberDeviceThunk(dev1));
        const networks = [btcSymbol, ltcSymbol];
        store.dispatch(discoveryActions.changeNetworks(networks, networks));
        const folder = { id: 'savings', name: 'Savings', accountKeys: [litecoin.key, acc1.key] };
        await store.dispatch(saveFolderThunk(folder));
        expect(selectLooseAccountKeys(store.getState())).toEqual([]);

        store.dispatch(discoveryActions.changeNetworks([btcSymbol], networks));
        expect(selectAccountFolders(store.getState())).toEqual([
            { ...folder, accountKeys: [acc1.key] },
        ]);
        await store.dispatch(
            moveAccountThunk({ accountKey: acc1.key, folderId: folder.id, index: 0 }),
        );
        store.dispatch(discoveryActions.changeNetworks(networks, networks));
        expect(selectAccountFolders(store.getState())).toEqual([{ ...folder, sort: 'custom' }]);
        store.dispatch(discoveryActions.changeNetworks([btcSymbol], networks));
        await store.dispatch(moveAccountThunk({ accountKey: acc1.key }));
        store.dispatch(discoveryActions.changeNetworks(networks, networks));
        expect(selectAccountFolders(store.getState())).toEqual([
            { ...folder, sort: 'custom', accountKeys: [litecoin.key] },
        ]);
        expect(selectLooseAccountKeys(store.getState())).toEqual([acc1.key]);
        await db.getItemsExtended('accounts');
        store.dispatch((await preloadStore())!);
        expect(selectAccountFolders(store.getState())).toEqual([
            { ...folder, sort: 'custom', accountKeys: [litecoin.key] },
        ]);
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
