import { combineReducers } from '@reduxjs/toolkit';

import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asGetter } from '@trezor/dependency-injection';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { blockchainActions } from './blockchainActions';
import { blockchainInitialState, prepareBlockchainReducer } from './blockchainReducer';
import {
    type SetCustomBackendThunkState,
    type SyncAccountsWithBlockchainThunkDeps,
    type SyncAccountsWithBlockchainThunkState,
    onBlockchainConnectThunk,
    setCustomBackendThunk,
    syncAccountsWithBlockchainThunk,
} from './blockchainThunks';
import { type GetOrFetchRawFeeInfoThunkState } from '../fees/feesThunks';
import {
    initialWalletSettingsState,
    prepareWalletSettingsReducer,
} from '../settings/walletSettingsReducer';

const blockchainReducer = prepareBlockchainReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadBlockchain: mockReducer() },
});
const walletSettingsReducer = prepareWalletSettingsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadWalletSettings: mockReducer() },
});

const btc = asNetworkSymbol('btc');
const electrumUrl = '127.0.0.1:50001:t';

const initStore = (enabledNetworks: NetworkSymbol[]) =>
    createTestCompositionRoot<void, SetCustomBackendThunkState>({
        reducer: combineReducers({
            wallet: combineReducers({
                blockchain: blockchainReducer,
                settings: walletSettingsReducer,
            }),
        }),
        preloadedState: {
            wallet: {
                blockchain: {
                    ...blockchainInitialState,
                    [btc]: {
                        ...blockchainInitialState[btc]!,
                        backends: {
                            selected: 'electrum' as const,
                            urls: { electrum: [electrumUrl] },
                        },
                    },
                },
                settings: {
                    ...initialWalletSettingsState,
                    enabledNetworks,
                },
            },
        },
    }).services.store;

describe(setCustomBackendThunk.name, () => {
    afterEach(() => jest.restoreAllMocks());

    it('requests a connection after applying a custom backend', async () => {
        const setCustomBackend = jest
            .spyOn(TrezorBlockchain, 'setCustomBackend')
            .mockResolvedValue({ success: true, payload: true });
        const reconnect = jest
            .spyOn(TrezorBlockchain, 'unsubscribeFiatRates')
            .mockResolvedValue({ success: true, payload: { subscribed: false } });
        const store = initStore([btc]);

        await store.dispatch(setCustomBackendThunk(btc));

        expect(setCustomBackend).toHaveBeenCalledWith({
            coin: 'btc',
            blockchainLink: { type: 'electrum', url: [electrumUrl] },
        });
        expect(reconnect).toHaveBeenCalledWith({ coin: 'btc', identity: undefined });
        const setCustomBackendOrder =
            setCustomBackend.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY;
        const reconnectOrder = reconnect.mock.invocationCallOrder[0] ?? Number.NEGATIVE_INFINITY;
        expect(setCustomBackendOrder).toBeLessThan(reconnectOrder);
    });

    it('applies the custom backend of a disabled network without connecting to it', async () => {
        const setCustomBackend = jest
            .spyOn(TrezorBlockchain, 'setCustomBackend')
            .mockResolvedValue({ success: true, payload: true });
        const reconnect = jest
            .spyOn(TrezorBlockchain, 'unsubscribeFiatRates')
            .mockResolvedValue({ success: true, payload: { subscribed: false } });
        const store = initStore([]);

        await store.dispatch(setCustomBackendThunk(btc));

        expect(setCustomBackend).toHaveBeenCalledWith({
            coin: 'btc',
            blockchainLink: { type: 'electrum', url: [electrumUrl] },
        });
        expect(reconnect).not.toHaveBeenCalled();
    });
});

const walletA = 'walletA@device:0';
const walletB = 'walletB@device:0';

const mockAccount = (symbol: string, descriptor: string, overrides: Partial<Account> = {}) =>
    mockWalletAccount({
        symbol: asNetworkSymbol(symbol),
        descriptor: asAccountDescriptor(descriptor),
        ...overrides,
    });

const accounts = [
    mockAccount('btc', 'btc_0'),
    mockAccount('btc', 'btc_1'),
    mockAccount('btc', 'btc_hidden', { visible: false }),
    mockAccount('eth', 'eth_a_0', { deviceState: walletA }),
    mockAccount('eth', 'eth_a_1', { deviceState: walletA }),
    mockAccount('eth', 'eth_a_hidden', { deviceState: walletA, visible: false }),
    mockAccount('eth', 'eth_b_0', { deviceState: walletB }),
];

const initSyncStore = () =>
    createTestCompositionRoot<
        SyncAccountsWithBlockchainThunkDeps,
        SyncAccountsWithBlockchainThunkState & GetOrFetchRawFeeInfoThunkState
    >({
        preloadedState: {
            wallet: {
                accounts,
                blockchain: blockchainInitialState,
                // fee info is already known, so the connect does not fetch it
                fees: { btc: { data: {} }, eth: { data: {} } },
                transactions: { transactions: {} },
            },
        },
        // the synced action carries a live timer handle
        serializableCheck: { ignoredActions: [blockchainActions.synced.type] },
        services: () => ({
            analytics: mockAnalytics<AnalyticsSharedEvents>(),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: asGetter(() => true),
            getTradedAccountKeys: asGetter(() => []),
        }),
    }).services.store;

describe('account sync per backend connection', () => {
    let getAccountInfo: jest.SpyInstance;

    beforeEach(() => {
        jest.useFakeTimers();
        jest.spyOn(TrezorBlockchain, 'subscribe').mockResolvedValue({
            success: true,
            payload: { subscribed: true },
        });
        getAccountInfo = jest.spyOn(TrezorBlockchain, 'getAccountInfo').mockResolvedValue({
            success: false,
            error: { message: 'offline', code: 'Backend_Disconnected' },
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    const fetched = () =>
        getAccountInfo.mock.calls.map(([params]) => [params.descriptor, params.identity]);

    it('syncs only the accounts of the wallet whose EVM connection connected', async () => {
        const store = initSyncStore();

        await store.dispatch(onBlockchainConnectThunk({ symbol: 'ETH', identity: walletA }));

        expect(fetched()).toEqual([
            ['eth_a_0', walletA],
            ['eth_a_1', walletA],
        ]);
    });

    it('syncs no account on the default connection of an EVM network, but keeps the sync timer', async () => {
        const store = initSyncStore();

        await store.dispatch(onBlockchainConnectThunk({ symbol: 'ETH' }));

        expect(getAccountInfo).not.toHaveBeenCalled();
        const synced = store.getActions().filter(blockchainActions.synced.match);
        expect(synced).toHaveLength(1);
        expect(synced[0]?.payload).toMatchObject({ symbol: 'eth', timeout: expect.anything() });
        expect(store.getActions().filter(blockchainActions.connected.match)).toHaveLength(1);
    });

    it('syncs every visible account on the connection of a network without identities', async () => {
        const store = initSyncStore();

        await store.dispatch(onBlockchainConnectThunk({ symbol: 'BTC' }));

        expect(fetched()).toEqual([
            ['btc_0', undefined],
            ['btc_1', undefined],
        ]);
    });

    it('syncs every visible account of all wallets when no connection is given', async () => {
        const store = initSyncStore();

        await store.dispatch(syncAccountsWithBlockchainThunk({ symbol: asNetworkSymbol('eth') }));

        expect(fetched()).toEqual([
            ['eth_a_0', walletA],
            ['eth_a_1', walletA],
            ['eth_b_0', walletB],
        ]);
    });
});
