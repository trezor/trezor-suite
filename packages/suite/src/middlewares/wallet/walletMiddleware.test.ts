import { type SelectedAccountState, selectedAccountReducer } from '@suite/account';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import {
    MODAL_CONTEXT_NONE,
    MODAL_OPEN_USER_CONTEXT,
    type ModalRootState,
    modalReducer,
    openDeferredModal,
} from '@suite/modal';
import { type RouterState } from '@suite/router';
import { deviceActions } from '@suite-common/device';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockGetIsWindowVisible, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type AccountsRefreshTimeState,
    type AccountsState,
    type FormDraftState,
    type SendState,
    type SyncAccountsWithBlockchainThunkDeps,
    type TransactionsState,
    accountsRefreshTimeReducer,
    blockchainActions,
    formDraftInitialState,
    formDraftReducer,
    prepareAccountsReducer,
    prepareBlockchainMiddleware,
    prepareBlockchainReducer,
    prepareBlockchainSubscriptionMiddleware,
    prepareSendFormReducer,
    prepareWalletSettingsReducer,
    setBitcoinAmountUnits,
} from '@suite-common/wallet-core';
import { type BlockchainNetworks, type WalletSettings } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFormDraftKey } from '@suite-common/wallet-utils';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { PROTO } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { updateWindowVisibility } from '#src/actions/suite/windowActions';
import walletMiddleware from '#src/middlewares/wallet/walletMiddleware';

import * as fixtures from './__fixtures__/walletMiddleware';
import { mockExtraDependenciesForReducers } from '../../../mocks/mockExtraDependenciesForReducers';

const accountsReducer = prepareAccountsReducer(mockExtraDependenciesForReducers);
const blockchainReducer = prepareBlockchainReducer(mockExtraDependenciesForReducers);
const walletSettingsReducer = prepareWalletSettingsReducer(mockExtraDependenciesForReducers);

const sendFormReducer = prepareSendFormReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadFormDrafts: mockReducer() },
});

interface Args {
    router?: Partial<RouterState>;
    accounts?: AccountsState;
    settings?: Partial<WalletSettings>;
    selectedAccount?: Partial<SelectedAccountState>;
    send?: Partial<SendState>;
    transactions?: Record<string, unknown[]>;
    isWindowVisible?: boolean;
}

type State = ModalRootState & {
    router: Pick<RouterState, 'app' | 'route'> & Partial<RouterState>;
    suite: Record<string, never>;
    device: { selectedDevice: Partial<TrezorDevice> };
    window: { isVisible: boolean };
    wallet: {
        accounts: AccountsState;
        accountsRefreshTime: AccountsRefreshTimeState;
        blockchain: BlockchainNetworks;
        transactions: TransactionsState;
        settings: WalletSettings;
        selectedAccount: SelectedAccountState;
        send: SendState;
        formDrafts: FormDraftState;
    };
};

const getInitialState = ({
    router,
    accounts,
    settings,
    selectedAccount,
    send,
    transactions,
    isWindowVisible = true,
}: Args = {}): State => ({
    router: {
        app: 'wallet',
        route: {
            name: 'wallet-index',
        },
        ...router,
    } as State['router'],
    suite: {},
    modal: { context: MODAL_CONTEXT_NONE },
    device: {
        // matches the default deviceState of mockWalletAccount, so the accounts count as
        // belonging to the selected device
        selectedDevice: { state: { staticSessionId: '1stTestnetAddress@device_id:0' } },
    },
    window: {
        isVisible: isWindowVisible,
    },
    wallet: {
        accounts: accounts || accountsReducer(undefined, { type: 'foo' } as any),
        accountsRefreshTime: accountsRefreshTimeReducer(undefined, { type: 'foo' } as any),
        blockchain: blockchainReducer(undefined, { type: 'foo' } as any),
        transactions: {
            transactions: (transactions || {}) as TransactionsState['transactions'],
            phishing: {},
            fetchStatusDetail: {},
        },
        settings: {
            ...walletSettingsReducer(undefined, { type: 'foo' } as any),
            ...settings,
        },
        selectedAccount: {
            ...selectedAccountReducer(undefined, { type: 'foo' } as any),
            ...selectedAccount,
            status: 'loaded',
        } as SelectedAccountState,
        send: { ...sendFormReducer(undefined, { type: 'foo' } as any), ...send },
        formDrafts: formDraftInitialState,
    },
});

const mockStore = (preloadedState: State) =>
    createTestCompositionRoot<SyncAccountsWithBlockchainThunkDeps, State>({
        middleware: [
            walletMiddleware,
            prepareBlockchainMiddleware(() => ({})),
            prepareBlockchainSubscriptionMiddleware(() => ({})),
        ],
        // the synced action carries a live timer handle, the review modal its decision
        serializableCheck: {
            ignoredActions: [blockchainActions.synced.type, MODAL_OPEN_USER_CONTEXT],
            ignoredPaths: ['modal'],
        },
        reducer: (state = preloadedState, action) => ({
            ...state,
            modal: modalReducer(state.modal, action),
            wallet: {
                ...state.wallet,
                accounts: accountsReducer(state.wallet.accounts, action),
                accountsRefreshTime: accountsRefreshTimeReducer(
                    state.wallet.accountsRefreshTime,
                    action,
                ),
                blockchain: blockchainReducer(state.wallet.blockchain, action),
                settings: walletSettingsReducer(state.wallet.settings, action),
                selectedAccount: selectedAccountReducer(
                    state.wallet.selectedAccount as any,
                    action,
                ),
                send: sendFormReducer(state.wallet.send, action),
                formDrafts: formDraftReducer(state.wallet.formDrafts, action),
            },
        }),
        preloadedState,
        services: () => ({
            analytics: mockDesktopAnalytics(),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: mockGetIsWindowVisible(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
        }),
    }).services.store;

// Testing walletMiddleware and blockchainSubscriptionMiddleware (subscribe/unsubscribe).
describe('walletMiddleware', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    fixtures.blockchainSubscription.forEach(f => {
        it(f.description, () => {
            const initialAccounts = f.initialAccounts.map((a: any) => mockWalletAccount(a));
            const store = mockStore(
                getInitialState({
                    accounts: initialAccounts,
                }),
            );

            f.actions.forEach((action: any) => {
                const payload = Array.isArray(action.payload)
                    ? // @ts-expect-error
                      action.payload.map(a => mockWalletAccount(a))
                    : {
                          ...action.payload,
                          account: mockWalletAccount(action.payload.account),
                      };
                store.dispatch({ ...action, payload });
            });

            const { subscribe, disconnect } = f.result;
            if (subscribe) {
                expect(TrezorBlockchain.subscribe).toHaveBeenCalledTimes(subscribe.called);
                if (subscribe.called) {
                    const accounts = subscribe.accounts?.map(a => mockWalletAccount(a)) ?? [];
                    expect(TrezorBlockchain.subscribe).toHaveBeenLastCalledWith(
                        expect.objectContaining({
                            accounts: accounts.map(a => expect.objectContaining(a)),
                            coin: subscribe.coin,
                        }),
                    );
                }
            }

            if (disconnect) {
                expect(TrezorBlockchain.disconnect).toHaveBeenCalledTimes(disconnect.called);
            }
        });
    });

    it('resets the send form and cancels its review only when another wallet is selected', async () => {
        const selectedDevice = mockSuiteDevice({
            state: { staticSessionId: '1stTestnetAddress@device_id:0' },
        });
        const store = mockStore({
            ...getInitialState({
                send: {
                    precomposedTx: {
                        type: 'final',
                        fee: '9137',
                        feePerByte: '0',
                        bytes: 200,
                        totalSpent: '9137',
                        max: undefined,
                        inputs: [],
                        outputs: [],
                        outputsPermutation: [],
                    },
                },
            }),
            device: { selectedDevice },
        });
        const decision = store.dispatch(
            openDeferredModal(
                { type: 'review-transaction' },
                { devicePath: selectedDevice.path, cancelWith: false },
            ),
        );

        store.dispatch(deviceActions.selectDevice(selectedDevice));

        expect(store.getState().wallet.send.precomposedTx).toBeDefined();
        expect(store.getState().modal.context).not.toBe(MODAL_CONTEXT_NONE);

        store.dispatch(
            deviceActions.selectDevice(
                mockSuiteDevice({
                    instance: 1,
                    state: { staticSessionId: 'secondTestnetAddress@device_id:1' },
                }),
            ),
        );

        expect(store.getState().wallet.send.precomposedTx).toBeUndefined();
        expect(store.getState().modal.context).toBe(MODAL_CONTEXT_NONE);
        await expect(decision).resolves.toBe(false);
    });

    describe('window visibility regain', () => {
        const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
        const pendingTx = { txid: 'abcd', blockHeight: -1, symbol: 'eth' };
        const confirmedTx = { txid: 'abcd', blockHeight: 100, symbol: 'eth' };

        it('refetches a visible account with a pending tx when the window becomes visible', () => {
            const store = mockStore(
                getInitialState({
                    accounts: [account],
                    transactions: { [account.key]: [pendingTx] },
                    isWindowVisible: false,
                }),
            );

            store.dispatch(updateWindowVisibility(true));

            expect(TrezorBlockchain.getAccountInfo).toHaveBeenCalledTimes(1);
        });

        it('does nothing when there is no pending tx', () => {
            const store = mockStore(
                getInitialState({
                    accounts: [account],
                    transactions: { [account.key]: [confirmedTx] },
                    isWindowVisible: false,
                }),
            );

            store.dispatch(updateWindowVisibility(true));

            expect(TrezorBlockchain.getAccountInfo).not.toHaveBeenCalled();
        });

        it('does nothing when the window was already visible', () => {
            const store = mockStore(
                getInitialState({
                    accounts: [account],
                    transactions: { [account.key]: [pendingTx] },
                    isWindowVisible: true,
                }),
            );

            store.dispatch(updateWindowVisibility(true));

            expect(TrezorBlockchain.getAccountInfo).not.toHaveBeenCalled();
        });

        it('does nothing when the window is being hidden', () => {
            const store = mockStore(
                getInitialState({
                    accounts: [account],
                    transactions: { [account.key]: [pendingTx] },
                    isWindowVisible: true,
                }),
            );

            store.dispatch(updateWindowVisibility(false));

            expect(TrezorBlockchain.getAccountInfo).not.toHaveBeenCalled();
        });

        it('re-checks sibling accounts of the network, so a receiver balance updates too', () => {
            const receiver = mockWalletAccount({
                symbol: asNetworkSymbol('eth'),
                descriptor: asAccountDescriptor('receiver'),
            });
            const store = mockStore(
                getInitialState({
                    accounts: [account, receiver],
                    transactions: { [account.key]: [pendingTx] },
                    isWindowVisible: false,
                }),
            );

            store.dispatch(updateWindowVisibility(true));

            expect(TrezorBlockchain.getAccountInfo).toHaveBeenCalledTimes(2);
        });

        it('kicks one sync per network even with multiple pending accounts', () => {
            const secondAccount = mockWalletAccount({
                symbol: asNetworkSymbol('eth'),
                descriptor: asAccountDescriptor('second'),
            });
            const store = mockStore(
                getInitialState({
                    accounts: [account, secondAccount],
                    transactions: {
                        [account.key]: [pendingTx],
                        [secondAccount.key]: [{ txid: 'efgh', blockHeight: -1, symbol: 'eth' }],
                    },
                    isWindowVisible: false,
                }),
            );

            store.dispatch(updateWindowVisibility(true));

            // one sync of the deduped symbol -> one basic fetch per visible account,
            // not one sync per pending account
            expect(TrezorBlockchain.getAccountInfo).toHaveBeenCalledTimes(2);
        });

        it('skips accounts that are not visible', () => {
            const hiddenAccount = mockWalletAccount({
                symbol: asNetworkSymbol('eth'),
                visible: false,
            });
            const store = mockStore(
                getInitialState({
                    accounts: [hiddenAccount],
                    transactions: { [hiddenAccount.key]: [pendingTx] },
                    isWindowVisible: false,
                }),
            );

            store.dispatch(updateWindowVisibility(true));

            expect(TrezorBlockchain.getAccountInfo).not.toHaveBeenCalled();
        });
    });

    it('have send form drafts, change amount units, return to a form', () => {
        fixtures.draftsFixtures.forEach(
            ({ initialState, action, expectedActions, expectedDrafts }) => {
                const store = mockStore(getInitialState(initialState));

                store.dispatch(action);

                // Omit irrelevant `metadata` property so it does not have to be included in the fixtures.
                const capturedActions = store.getActions().map(capturedAction => ({
                    type: capturedAction.type,
                    payload: capturedAction.payload,
                }));

                expect(capturedActions).toEqual(expectedActions);
                expect(store.getState().wallet.send?.drafts).toEqual(expectedDrafts);
            },
        );
    });

    it.each([
        ['converts the drafts when the unit changes', PROTO.AmountUnit.BITCOIN, '1000'],
        ['keeps the drafts when the unit stays the same', PROTO.AmountUnit.SATOSHI, '0.00001'],
    ])('%s in the settings', (_, bitcoinAmountUnit, amount) => {
        const account = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
        const tradingKey = getFormDraftKey('trading-exchange', account.key);
        const getDraft = (draftAmount: string) => ({ outputs: [{ amount: draftAmount }] }) as any;
        const state = getInitialState({
            router: { app: 'settings' },
            accounts: [account],
            settings: { bitcoinAmountUnit },
            send: { drafts: { [account.key]: getDraft('0.00001') } },
        });
        state.wallet.formDrafts = { [tradingKey]: getDraft('0.00001') };
        const store = mockStore(state);

        store.dispatch(setBitcoinAmountUnits(PROTO.AmountUnit.SATOSHI));

        const { send, formDrafts } = store.getState().wallet;
        expect(send.drafts).toEqual({ [account.key]: getDraft(amount) });
        expect(formDrafts).toEqual({ [tradingKey]: getDraft(amount) });
    });
});
