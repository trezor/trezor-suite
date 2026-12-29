import { combineReducers } from '@reduxjs/toolkit';

import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { deviceReducerInitialState } from '@suite-common/device';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { mockOnModalCancel } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { TrezorBlockchain } from '@trezor/blockchain-core';
import { asGetter } from '@trezor/dependency-injection';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_PUSH_ERROR_CODES } from '@trezor/network-solana/constants';

import { type SendState } from './sendFormReducer';
import {
    type PushSendFormTransactionThunkDeps,
    type PushSendFormTransactionThunkState,
    pushSendFormTransactionThunk,
} from './sendFormThunks';
import { accountsInitialState } from '../accounts/accountsReducer';
import { blockchainInitialState } from '../blockchain/blockchainReducer';
import { earnTransactionsReducer } from '../earn/earnTransactionsReducer';
import { feesInitialState } from '../fees/feesReducer';
import { initialWalletSettingsState } from '../settings/walletSettingsReducer';
import { stellarContractTokensInitialState } from '../token/stellarContractTokensSlice';
import { transactionsActions } from '../transactions/transactionsActions';
import { transactionsInitialState } from '../transactions/transactionsReducer';

// The account sync a sent transaction starts would keep its timer running past the test.
jest.mock('../blockchain/blockchainThunks', () => ({
    ...jest.requireActual('../blockchain/blockchainThunks'),
    syncAccountsWithBlockchainThunk: () => () => undefined,
}));

// The runtime is reduced to the signature reader the recovery of an unconfirmed push calls.
jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: () =>
        Promise.resolve({ getTransactionSignature: (rawTx: string) => `signature(${rawTx})` }),
}));

const selectedAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const precomposedTx: PrecomposedTransactionFinal = {
    type: 'final',
    totalSpent: '1000',
    fee: '100',
    feePerByte: '1',
    bytes: 100,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
};
const send: SendState = {
    drafts: {},
    serializedTx: { tx: '0xsigned', symbol: selectedAccount.symbol },
    precomposedTx,
};

const initStore = (sendState = send) =>
    createTestCompositionRoot<PushSendFormTransactionThunkDeps, PushSendFormTransactionThunkState>({
        preloadedState: { device: deviceReducerInitialState, wallet: { send: sendState } },
        extra: { actions: { onModalCancel: mockOnModalCancel() } },
        services: () => ({
            analytics: mockAnalytics<AnalyticsSharedEvents>(),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: asGetter(() => true),
            getTradedAccountKeys: asGetter(() => []),
        }),
    }).services.store;

// The earn transactions are reduced for real, so a replacement can be traced to what it replaces.
const initStoreTrackingEarnTransactions = (replacement: PrecomposedTransactionFinal) =>
    createTestCompositionRoot<PushSendFormTransactionThunkDeps, PushSendFormTransactionThunkState>({
        reducer: {
            device: () => deviceReducerInitialState,
            notifications: () => [],
            tokenDefinitions: () => ({}),
            wallet: combineReducers({
                accounts: () => accountsInitialState,
                blockchain: () => blockchainInitialState,
                earnTransactions: earnTransactionsReducer,
                fees: () => feesInitialState,
                send: (): SendState => ({
                    ...send,
                    precomposedTx: replacement,
                    serializedTx: { tx: '0xreplacement', symbol: selectedAccount.symbol },
                }),
                settings: () => initialWalletSettingsState,
                stellarContractTokens: () => stellarContractTokensInitialState,
                transactions: () => transactionsInitialState,
            }),
        },
        extra: { actions: { onModalCancel: mockOnModalCancel() } },
        services: () => ({
            analytics: mockAnalytics<AnalyticsSharedEvents>(),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: asGetter(() => true),
            getTradedAccountKeys: asGetter(() => []),
        }),
    }).services.store;

describe('pushSendFormTransactionThunk', () => {
    afterEach(() => jest.restoreAllMocks());

    it('preserves the message and code of a rejected serialized error', async () => {
        const code = 'Backend_Disconnected';
        const message = 'Transport unavailable';
        jest.spyOn(TrezorBlockchain, 'pushTransaction').mockRejectedValueOnce({ code, message });
        const store = initStore();

        await expect(
            store
                .dispatch(
                    pushSendFormTransactionThunk({
                        selectedAccount,
                        isMevProtectionEnabled: false,
                    }),
                )
                .unwrap(),
        ).rejects.toEqual({ error: 'push-transaction-failed', errorCode: code, message });
        expect(store.getActions().filter(notificationsActions.addToast.match)).toEqual([
            expect.objectContaining({
                payload: expect.objectContaining({ type: 'broadcast-tx-error', error: message }),
            }),
        ]);
    });

    it('uses the error code when a rejected broadcast has no message', async () => {
        const code = 'Backend_Disconnected';
        jest.spyOn(TrezorBlockchain, 'pushTransaction').mockRejectedValueOnce({ code });
        const store = initStore();

        await expect(
            store
                .dispatch(
                    pushSendFormTransactionThunk({
                        selectedAccount,
                        isMevProtectionEnabled: false,
                    }),
                )
                .unwrap(),
        ).rejects.toEqual({ error: 'push-transaction-failed', errorCode: code, message: code });
        expect(store.getActions().filter(notificationsActions.addToast.match)).toEqual([
            expect.objectContaining({
                payload: expect.objectContaining({ type: 'broadcast-tx-error', error: code }),
            }),
        ]);
    });

    it('counts a Solana push the node may have taken as sent under its signature', async () => {
        const solanaAccount = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
        jest.spyOn(TrezorBlockchain, 'pushTransaction').mockRejectedValueOnce({
            code: SOLANA_PUSH_ERROR_CODES.confirmationUnknown,
            message: 'The transaction may have been sent.',
        });
        const store = initStore({
            ...send,
            serializedTx: { tx: 'signedsolanatx', symbol: solanaAccount.symbol },
        });

        await expect(
            store
                .dispatch(
                    pushSendFormTransactionThunk({
                        selectedAccount: solanaAccount,
                        isMevProtectionEnabled: false,
                    }),
                )
                .unwrap(),
        ).resolves.toMatchObject({ success: true, payload: { txid: 'signature(signedsolanatx)' } });
        expect(store.getActions().filter(notificationsActions.addToast.match)).toEqual([
            expect.objectContaining({
                payload: expect.objectContaining({
                    type: 'tx-sent',
                    txid: 'signature(signedsolanatx)',
                }),
            }),
        ]);
    });

    it('rejects without a toast when the signed transaction is missing', async () => {
        const pushTransaction = jest.spyOn(TrezorBlockchain, 'pushTransaction');
        const store = initStore({ drafts: {} });

        await expect(
            store
                .dispatch(
                    pushSendFormTransactionThunk({
                        selectedAccount,
                        isMevProtectionEnabled: false,
                    }),
                )
                .unwrap(),
        ).rejects.toEqual({ error: 'push-transaction-failed', message: 'Transaction not found.' });
        expect(pushTransaction).not.toHaveBeenCalled();
        expect(store.getActions().filter(notificationsActions.addToast.match)).toEqual([]);
    });
});

describe('pushSendFormTransactionThunk replacing an earn transaction', () => {
    const pushReplacement = (store: ReturnType<typeof initStoreTrackingEarnTransactions>) =>
        store.dispatch(
            pushSendFormTransactionThunk({ selectedAccount, isMevProtectionEnabled: false }),
        );

    beforeEach(() => {
        jest.spyOn(TrezorBlockchain, 'pushTransaction').mockResolvedValue({
            success: true,
            payload: { txid: '0xpushedtxid' },
        });
    });

    afterEach(() => jest.restoreAllMocks());

    it.each([
        { flow: 'wrap', isCancellation: false },
        { flow: 'stake', isCancellation: true },
    ] as const)(
        'keeps the sent toast when speeding up $flow (cancel=$isCancellation)',
        async ({ flow, isCancellation }) => {
            const store = initStoreTrackingEarnTransactions({
                ...precomposedTx,
                rbfType: 'bump-fee',
                prevTxid: 'original',
                feeDifference: '1',
                useNativeRbf: false,
            });
            store.dispatch(
                transactionsActions.transactionBroadcastStatus({
                    account: selectedAccount,
                    flow,
                    isCancellation,
                    status: 'success',
                    txid: 'original',
                }),
            );

            await pushReplacement(store);

            expect(store.getActions().filter(notificationsActions.addToast.match)).toEqual([
                expect.objectContaining({ payload: expect.objectContaining({ type: 'tx-sent' }) }),
            ]);
            expect(
                store.getActions().filter(transactionsActions.transactionBroadcastStatus.match),
            ).toHaveLength(2);
            expect(store.getState().wallet.earnTransactions).toMatchObject({
                [selectedAccount.key + ':0xpushedtxid']: { flow, isCancellation, isRbf: true },
            });
        },
    );

    it.each(['stake', 'yield-deposit'] as const)(
        'keeps an on-chain cancel separate from %s success',
        async flow => {
            const store = initStoreTrackingEarnTransactions({
                ...precomposedTx,
                rbfType: 'cancel',
                prevTxid: 'original',
            });
            store.dispatch(
                transactionsActions.transactionBroadcastStatus({
                    account: selectedAccount,
                    flow,
                    status: 'success',
                    txid: 'original',
                }),
            );

            await pushReplacement(store).unwrap();

            expect(
                store
                    .getActions()
                    .filter(transactionsActions.transactionBroadcastStatus.match)
                    .at(-1)?.payload,
            ).toEqual({
                account: selectedAccount,
                flow,
                isCancellation: true,
                prevTxid: 'original',
                isRbf: true,
                status: 'success',
                txid: '0xpushedtxid',
            });
            expect(store.getState().wallet.earnTransactions).toMatchObject({
                [selectedAccount.key + ':original']: { flow },
            });
        },
    );
});
