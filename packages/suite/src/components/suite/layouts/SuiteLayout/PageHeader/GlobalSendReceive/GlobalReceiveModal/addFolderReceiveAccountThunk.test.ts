import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { tokenDefinitionsInitialState } from '@suite-common/token-definitions';
import {
    accountsActions,
    blockchainInitialState,
    initialWalletSettingsState,
    prepareAccountsReducer,
    stellarContractTokensInitialState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    accountFoldersReducer,
    selectAccountFolders,
    selectHiddenAccountKeys,
    selectLooseAccountKeys,
    updateAccountFolders,
} from '#src/reducers/wallet/accountFolders';
import { type AccountReference } from '#src/types/wallet/accountFolders';

import {
    type AddFolderReceiveAccountThunkDeps,
    type AddFolderReceiveAccountThunkState,
    addFolderReceiveAccountThunk,
    selectFolderReceiveDestination,
} from './addFolderReceiveAccountThunk';
import { mockExtraDependenciesForReducers } from '../../../../../../../../mocks/mockExtraDependenciesForReducers';

const mockRunAdditionalDiscovery = jest.fn();

jest.mock('@suite-common/wallet-core', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        ...jest.requireActual('@suite-common/wallet-core'),
        runAdditionalDiscoveryThunk: createThunk(
            '@test/runAdditionalDiscovery',
            (params: unknown) => mockRunAdditionalDiscovery(params),
        ),
    };
});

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
        tokenDefinitions: tokenDefinitionsInitialState,
        notifications: [],
        wallet: {
            discovery: {},
            blockchain: blockchainInitialState,
            settings: { ...initialWalletSettingsState, enabledNetworks },
            stellarContractTokens: stellarContractTokensInitialState,
            transactions: transactionsInitialState,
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

    return createTestCompositionRoot<
        AddFolderReceiveAccountThunkDeps,
        AddFolderReceiveAccountThunkState
    >({
        services: () => ({
            analytics: mockAnalytics<AnalyticsSharedEvents>(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
            reportSecurityCheck: jest.fn(),
        }),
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
    const eth = asNetworkSymbol('eth');
    const base = asNetworkSymbol('base');
    const address = asAccountDescriptor('first');
    const ethereum = mockWalletAccount({ symbol: eth, descriptor: address, empty: true });
    const onBase = mockWalletAccount({ symbol: base, descriptor: address, empty: true });

    it('reuses the unused standard address on Base even when Ledger has activity', async () => {
        const ledger = mockWalletAccount({
            symbol: eth,
            accountType: 'ledger',
            descriptor: asAccountDescriptor('ledger'),
            path: "m/44'/60'/1'/0/0",
        });
        const store = createStore([ethereum, onBase, ledger]);
        const result = await store
            .dispatch(addFolderReceiveAccountThunk({ symbol: base, folderId, index: 0 }))
            .unwrap();

        expect(result?.key).toBe(onBase.key);
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual([ethereum.key]);
        expect(selectLooseAccountKeys(store.getState())).toEqual([ledger.key]);
    });

    it('discovers the next address on all chains when only its Ethereum sibling is funded', async () => {
        const next = {
            index: 1,
            empty: true,
            visible: false,
            descriptor: asAccountDescriptor('next'),
        };
        const nextEth = mockWalletAccount({ ...next, symbol: eth });
        const nextBase = mockWalletAccount({ ...next, symbol: base });
        const store = createStore([{ ...ethereum, empty: false }, onBase, nextEth, nextBase]);
        mockRunAdditionalDiscovery.mockImplementationOnce(() => {
            store.dispatch(accountsActions.changeAccountVisibility(nextEth));
            store.dispatch(accountsActions.changeAccountVisibility(nextBase));
        });

        const result = await store
            .dispatch(addFolderReceiveAccountThunk({ symbol: base, folderId, index: 1 }))
            .unwrap();

        expect(mockRunAdditionalDiscovery).toHaveBeenCalledWith({
            staticSessionId: first.deviceState,
            trigger: 'add-account',
            addEvmAccount: { accountType: 'normal', index: 1 },
        });
        expect(result?.key).toBe(nextBase.key);
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual([nextEth.key]);
        expect(selectLooseAccountKeys(store.getState())).toEqual([ethereum.key]);
    });

    it('reuses the loose address left by interrupted discovery without adding another one', async () => {
        const next = { index: 1, empty: true, descriptor: asAccountDescriptor('next') };
        const nextEth = mockWalletAccount({ ...next, symbol: eth });
        const nextBase = mockWalletAccount({ ...next, symbol: base });
        const store = createStore([{ ...ethereum, empty: false }, onBase, nextEth, nextBase]);

        expect(selectFolderReceiveDestination(store.getState(), base)).toMatchObject({ index: 1 });
        const result = await store
            .dispatch(addFolderReceiveAccountThunk({ symbol: base, folderId, index: 1 }))
            .unwrap();

        expect(result?.key).toBe(nextBase.key);
        expect(selectAccountFolders(store.getState())[0]?.accountKeys).toEqual([nextEth.key]);
        expect(selectLooseAccountKeys(store.getState())).toEqual([ethereum.key]);
    });

    it('never moves a shared address from Hidden or another folder through its Base sibling', async () => {
        const store = createStore([ethereum, onBase], [ethereum]);
        const receive = () =>
            store
                .dispatch(addFolderReceiveAccountThunk({ symbol: base, folderId, index: 0 }))
                .unwrap();

        expect(await receive()).toBeUndefined();
        expect(selectHiddenAccountKeys(store.getState())).toEqual([ethereum.key]);

        store.dispatch(
            updateAccountFolders({
                deviceState: first.deviceState,
                layout: {
                    folders: [
                        { id: folderId, name: 'Savings', accounts: [] },
                        { id: 'other', name: 'Other', accounts: [ethereum] },
                    ],
                    looseAccounts: [],
                    tipSeen: true,
                },
            }),
        );
        expect(await receive()).toBeUndefined();
        expect(selectAccountFolders(store.getState())[1]?.accountKeys).toEqual([ethereum.key]);
    });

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
        const hidden = mockWalletAccount({ symbol: eth, empty: true });
        const store = createStore([hidden], [hidden]);

        expect(selectFolderReceiveDestination(store.getState(), eth)).toBe(
            'MODAL_ADD_ACCOUNT_NO_EMPTY_ACCOUNT',
        );
    });

    it('does not activate a discovered account after an unused Ethereum account', async () => {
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
