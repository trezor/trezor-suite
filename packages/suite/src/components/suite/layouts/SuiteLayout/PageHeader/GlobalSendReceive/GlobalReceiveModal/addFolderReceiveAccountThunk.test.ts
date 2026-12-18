import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    blockchainInitialState,
    initialWalletSettingsState,
    prepareAccountsReducer,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    accountFoldersReducer,
    selectAccountFolders,
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
} from '#src/reducers/wallet/accountFolders';
import { type AccountReference } from '#src/types/wallet/accountFolders';

import {
    type AddFolderReceiveAccountThunkState,
    addFolderReceiveAccountThunk,
    selectFolderReceiveDestination,
} from './addFolderReceiveAccountThunk';
import { mockExtraDependenciesForReducers } from '../../../../../../../../mocks/mockExtraDependenciesForReducers';

const symbol = asNetworkSymbol('btc');
const first = mockWalletAccount({ symbol, empty: true });
const folderId = 'savings';
const accountsReducer = prepareAccountsReducer(mockExtraDependenciesForReducers);

const createStore = (accounts: Account[], hiddenAccounts: AccountReference[] = []) => {
    const enabledNetworks = [...new Set(accounts.map(account => account.symbol))];
    const device = mockSuiteDevice({
        connected: true,
        available: true,
        state: { staticSessionId: first.deviceState },
    });
    const preloadedState: AddFolderReceiveAccountThunkState = {
        networks: mockNetworksState(enabledNetworks),
        device: { devices: [device], selectedDevice: device, buttonRequestsByPath: {} },
        persistentDeviceData: { devices: [] },
        wallet: {
            discovery: {},
            blockchain: blockchainInitialState,
            settings: { ...initialWalletSettingsState, enabledNetworks },
            accounts,
            accountFolders: {
                [first.deviceState]: {
                    folders: [{ id: folderId, name: 'Savings', accounts: [] }],
                    looseAccounts: [],
                    hiddenAccounts,
                    tipSeen: true,
                },
            },
        },
    };

    return createTestCompositionRoot<void, AddFolderReceiveAccountThunkState>({
        reducer: (state = preloadedState, action) => ({
            ...state,
            wallet: {
                ...state.wallet,
                accounts: accountsReducer(state.wallet.accounts, action),
                accountFolders: accountFoldersReducer(state.wallet.accountFolders, action),
            },
        }),
    }).services.store;
};

describe(addFolderReceiveAccountThunk.name, () => {
    it('adds the unused first account discovered on a newly enabled network', async () => {
        const store = createStore([first]);
        const result = await store
            .dispatch(addFolderReceiveAccountThunk({ symbol, folderId, index: 0 }))
            .unwrap();

        expect(result?.key).toBe(first.key);
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual([first.key]);
        expect(selectLooseAccountKeys(store.getState())).toEqual([]);
    });

    it('activates the next discovered account without moving the funded account', async () => {
        const next = mockWalletAccount({
            symbol,
            index: 1,
            empty: true,
            visible: false,
            descriptor: asAccountDescriptor('second'),
        });
        const store = createStore([next, mockWalletAccount({ symbol })]);
        expect(selectFolderReceiveDestination(store.getState(), symbol)).toMatchObject({
            index: 1,
        });

        const result = await store
            .dispatch(addFolderReceiveAccountThunk({ symbol, folderId, index: 1 }))
            .unwrap();

        expect(result?.visible).toBe(true);
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual([next.key]);
        expect(selectLooseAccountKeys(store.getState())).toEqual([first.key]);
    });

    it('never restores an explicitly hidden account when receiving into a folder', async () => {
        const store = createStore([first], [first]);
        const result = await store
            .dispatch(addFolderReceiveAccountThunk({ symbol, folderId, index: 0 }))
            .unwrap();

        expect(result).toBeUndefined();
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual([]);
        expect(selectHiddenAccountKeys(store.getState())).toEqual([first.key]);
    });

    it('does not skip an empty Ethereum account hidden from the sidebar', () => {
        const eth = asNetworkSymbol('eth');
        const hidden = mockWalletAccount({ symbol: eth, empty: true });
        const store = createStore([hidden], [hidden]);

        expect(selectFolderReceiveDestination(store.getState(), eth)).toBe(
            'MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT',
        );
    });

    it('does not activate a discovered account after an unused Ethereum account', async () => {
        const eth = asNetworkSymbol('eth');
        const unused = mockWalletAccount({
            symbol: eth,
            index: 1,
            empty: true,
            descriptor: asAccountDescriptor('unused'),
        });
        const next = mockWalletAccount({
            symbol: eth,
            index: 2,
            empty: true,
            visible: false,
            descriptor: asAccountDescriptor('next'),
        });
        const store = createStore([mockWalletAccount({ symbol: eth }), unused, next]);
        const result = await store
            .dispatch(addFolderReceiveAccountThunk({ symbol: eth, folderId, index: 2 }))
            .unwrap();

        expect(result).toBeUndefined();
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual([]);
        expect(selectLooseAccountKeys(store.getState())).toContain(unused.key);
        expect(selectLooseAccountKeys(store.getState())).not.toContain(next.key);
    });

    it('requires fresh confirmation if the proposed Ethereum account is no longer available', async () => {
        const eth = asNetworkSymbol('eth');
        const hidden = mockWalletAccount({ symbol: eth });
        const store = createStore([hidden], [hidden]);

        expect(selectFolderReceiveDestination(store.getState(), eth)).toMatchObject({ index: 1 });
        const result = await store
            .dispatch(addFolderReceiveAccountThunk({ symbol: eth, folderId, index: 0 }))
            .unwrap();

        expect(result).toBeUndefined();
        expect(selectHiddenAccountKeys(store.getState())).toEqual([hidden.key]);
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual([]);
    });
});
