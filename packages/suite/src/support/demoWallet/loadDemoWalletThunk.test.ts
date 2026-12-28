import { combineReducers, isAction } from '@reduxjs/toolkit';

import { type DesktopBluetoothDevice } from '@suite/bluetooth';
import { metadataActions } from '@suite/metadata';
import { prepareInitialState as prepareBluetoothInitialState } from '@suite-common/bluetooth';
import { deviceActions, deviceInitialState, prepareDeviceReducer } from '@suite-common/device';
import {
    persistentDeviceDataInitialState,
    preparePersistentDeviceDataReducer,
} from '@suite-common/persistent-device-data';
import {
    type SuiteSyncDataRootState,
    suiteSyncDataActions,
    suiteSyncDataReducer,
} from '@suite-common/suite-sync';
import { type ThpSuiteCredentials } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { initialThpState, prepareThpReducer } from '@suite-common/thp';
import { DefinitionType, getTokenDefinitionThunk } from '@suite-common/token-definitions';
import {
    type TransactionsRootState,
    blockchainInitialState,
    fetchAllTransactionsForAccountThunk,
    fetchFiatRatesThunk,
    initialWalletSettingsState,
    prepareAccountsReducer,
    prepareFiatRatesReducer,
    prepareTransactionsReducer,
    prepareWalletSettingsReducer,
    selectAreAllTransactionsLoaded,
} from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asGetter } from '@trezor/dependency-injection';
import { parseStaticSessionId } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import * as STORAGE from '#src/actions/suite/constants/storageConstants';
import { storageLoad } from '#src/actions/suite/storageLifecycleActions';
import { storageLoadReducers } from '#src/support/storageLoadReducers';

import { createDemoWallet } from './createDemoWallet';
import { createLargeDemoWallet, getLargeDemoWalletTokenContracts } from './createLargeDemoWallet';
import { DEMO_WALLET_STATIC_SESSION_ID, demoWalletDevice } from './demoWalletDevice';
import {
    type LoadDemoWalletThunkDeps,
    type LoadDemoWalletThunkState,
    loadDemoWalletThunk,
} from './loadDemoWalletThunk';

// The fiat rates are the one thing the thunk asks the network for in these tests. The thunk does
// not wait for them, so the requests never answer here: an answer would dispatch into a store
// whose test has already ended.
jest.mock('@suite-common/fiat-services', () => ({
    ...jest.requireActual('@suite-common/fiat-services'),
    fetchCurrentFiatRates: jest.fn(() => new Promise(() => {})),
    fetchLastWeekFiatRates: jest.fn(() => new Promise(() => {})),
}));

type TestState = LoadDemoWalletThunkState & TransactionsRootState & SuiteSyncDataRootState;

const BITCOIN = asNetworkSymbol('btc');
const LITECOIN = asNetworkSymbol('ltc');

const reducerDeps = {
    actionTypes: {
        storageLoad: STORAGE.LOAD,
        setDeviceMetadata: '@metadata/set-device-metadata',
        setDeviceMetadataPasswords: '@metadata/set-device-metadata-passwords',
    },
    reducers: storageLoadReducers,
};

const storedDevice = mockSuiteDevice({ remember: true, connected: false });
const storedAccount = mockWalletAccount({ symbol: BITCOIN });
const thpCredentials: ThpSuiteCredentials[] = [
    {
        trezor_static_public_key: 'trezor-key',
        host_static_key: 'host-key',
        credential: 'credential',
        autoconnect: false,
        connectionCounter: 3,
    },
];

const preloadedState: TestState = {
    device: { ...deviceInitialState, devices: [storedDevice], selectedDevice: storedDevice },
    wallet: {
        accounts: [storedAccount],
        transactions: { transactions: {}, phishing: {}, fetchStatusDetail: {} },
        settings: { ...initialWalletSettingsState, enabledNetworks: [BITCOIN, LITECOIN] },
        fiat: { current: {}, lastWeek: {}, historic: {} },
        blockchain: blockchainInitialState,
    },
    tokenDefinitions: {},
    thp: { ...initialThpState, credentials: thpCredentials },
    bluetooth: prepareBluetoothInitialState<DesktopBluetoothDevice>(),
    persistentDeviceData: persistentDeviceDataInitialState,
    suiteSyncData: { wallets: {} },
};

const extra: LoadDemoWalletThunkDeps = {
    // No network gets token definitions fetched, which keeps the tests off the network.
    services: { getTokenDefinitionsEnabledNetworks: asGetter(() => []) },
};

const loadIntoStore = async () => {
    const { services } = createTestCompositionRoot<LoadDemoWalletThunkDeps, TestState>({
        preloadedState,
        reducer: combineReducers({
            device: prepareDeviceReducer(reducerDeps),
            wallet: combineReducers({
                accounts: prepareAccountsReducer({
                    ...reducerDeps,
                    actions: { setAccountAddMetadata: metadataActions.setAccountAdd },
                }),
                transactions: prepareTransactionsReducer(reducerDeps),
                settings: prepareWalletSettingsReducer(reducerDeps),
                fiat: prepareFiatRatesReducer(reducerDeps),
                blockchain: (state = preloadedState.wallet.blockchain) => state,
            }),
            tokenDefinitions: (state = preloadedState.tokenDefinitions) => state,
            thp: prepareThpReducer(reducerDeps),
            bluetooth: (state = preloadedState.bluetooth) => state,
            persistentDeviceData: preparePersistentDeviceDataReducer(reducerDeps),
            suiteSyncData: suiteSyncDataReducer,
        }),
        services: () => extra.services,
    });

    await services.store.dispatch(loadDemoWalletThunk());

    return services.store;
};

describe('loadDemoWalletThunk', () => {
    const demoWallet = createDemoWallet();
    const demoAccountKeys = demoWallet.accounts.map(({ account }) => account.key);

    it('loads the wallet, marks its histories complete and only then selects it', async () => {
        const state: TestState = {
            ...preloadedState,
            // What the device reducer holds once the payload is loaded.
            device: { ...deviceInitialState, devices: [mockSuiteDevice(demoWalletDevice)] },
        };
        const getState = () => state;
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await loadDemoWalletThunk()(dispatch, getState, extra);

        const types = actions.filter(isAction).map(({ type }) => type);
        const loadIndex = types.indexOf(storageLoad.type);
        const lastCompleteIndex = types.lastIndexOf(
            fetchAllTransactionsForAccountThunk.fulfilled.type,
        );
        const selectIndex = types.indexOf(deviceActions.selectDevice.type);

        expect(types.filter(type => type === storageLoad.type)).toHaveLength(1);
        expect(loadIndex).toBeGreaterThan(-1);
        expect(lastCompleteIndex).toBeGreaterThan(loadIndex);
        expect(selectIndex).toBeGreaterThan(lastCompleteIndex);
        expect(
            actions
                .filter(fetchAllTransactionsForAccountThunk.fulfilled.match)
                .map(action => action.meta.arg.accountKey),
        ).toEqual(demoAccountKeys);
        expect(actions).toContainEqual(
            expect.objectContaining({
                type: deviceActions.selectDevice.type,
                payload: expect.objectContaining({
                    state: { staticSessionId: DEMO_WALLET_STATIC_SESSION_ID },
                }),
            }),
        );
        expect(actions).toContainEqual(
            expect.objectContaining({ type: suiteSyncDataActions.upsertManyOutputs.type }),
        );
        expect(
            actions
                .filter(fetchFiatRatesThunk.pending.match)
                .map(action => action.meta.arg.rateType),
        ).toEqual(['current', 'lastWeek']);
    });

    it('loads a payload that holds the demo wallet and what the session has to keep', async () => {
        const getState = () => preloadedState;
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await loadDemoWalletThunk()(dispatch, getState, extra);

        const payload = actions.find(storageLoad.match)?.payload;

        expect(payload).toMatchObject({
            devices: [demoWalletDevice],
            accounts: demoWallet.accounts.map(({ account }) => account),
            thp: { credentials: thpCredentials },
            bluetooth: { knownDevices: [] },
            persistentDeviceData: [],
        });
        expect(payload?.devices[0]).toMatchObject({ remember: false, connected: false });
        expect(payload?.txs).toHaveLength(
            demoWallet.accounts.reduce((sum, { transactions }) => sum + transactions.length, 0),
        );
    });

    it('replaces the wallets in memory and selects the demo wallet', async () => {
        const store = await loadIntoStore();
        const { device, wallet } = store.getState();

        expect(device.devices).toHaveLength(1);
        expect(device.devices[0]?.id).toBe(demoWalletDevice.id);
        expect(device.selectedDevice?.state?.staticSessionId).toBe(DEMO_WALLET_STATIC_SESSION_ID);
        expect(wallet.accounts.map(({ key }) => key).toSorted()).toEqual(
            demoAccountKeys.toSorted(),
        );
    });

    it('marks the history of every demo account as fully loaded', async () => {
        const store = await loadIntoStore();
        const state = store.getState();

        demoWallet.accounts.forEach(({ account, transactions }) => {
            expect(selectAreAllTransactionsLoaded(state, account.key)).toBe(true);
            // An account without a history has no entry in the store at all.
            expect(state.wallet.transactions.transactions[account.key] ?? []).toEqual(transactions);
        });
    });

    it('enables the networks of the demo accounts next to those already enabled', async () => {
        const store = await loadIntoStore();

        expect(store.getState().wallet.settings.enabledNetworks.toSorted()).toEqual(
            ['ada', 'base', 'btc', 'eth', 'ltc', 'sol', 'trx', 'xrp'].map(asNetworkSymbol),
        );
    });

    it('loads the large wallet on request and makes its made-up tokens known', async () => {
        const getState = () => preloadedState;
        const { actions, dispatch } = createMockDispatch({ getState, extra });
        const largeWallet = createLargeDemoWallet();

        await loadDemoWalletThunk({ size: 'large' })(dispatch, getState, extra);

        expect(actions.find(storageLoad.match)?.payload.accounts).toHaveLength(
            largeWallet.accounts.length,
        );

        const known = actions.filter(getTokenDefinitionThunk.fulfilled.match);

        expect(known.map(action => action.meta.arg)).toEqual(
            [...getLargeDemoWalletTokenContracts().keys()].map(symbol => ({
                symbol,
                type: DefinitionType.COIN,
            })),
        );
        expect(known[0]?.payload).toEqual(
            getLargeDemoWalletTokenContracts().get(asNetworkSymbol('eth')),
        );
    });

    it('leaves the token definitions alone for the demo wallet', async () => {
        const getState = () => preloadedState;
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await loadDemoWalletThunk()(dispatch, getState, extra);

        expect(actions.filter(getTokenDefinitionThunk.fulfilled.match)).toHaveLength(0);
    });

    it('keeps the THP credentials of the session', async () => {
        const store = await loadIntoStore();

        expect(store.getState().thp.credentials).toEqual(thpCredentials);
    });

    it('seeds dollar rates for the transactions and the label of the labelled output', async () => {
        const store = await loadIntoStore();
        const { wallet, suiteSyncData } = store.getState();

        expect(Object.keys(wallet.fiat.historic ?? {})).toEqual(
            expect.arrayContaining([
                'btc-usd',
                'eth-usd',
                'sol-usd',
                'ada-usd',
                'trx-usd',
                'xrp-usd',
            ]),
        );
        const { walletDescriptor } = parseStaticSessionId(DEMO_WALLET_STATIC_SESSION_ID);

        expect(Object.values(suiteSyncData.wallets[walletDescriptor]?.outputs ?? {})).toEqual(
            demoWallet.outputLabels,
        );
    });
});
