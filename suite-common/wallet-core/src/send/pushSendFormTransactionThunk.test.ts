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
import { asNetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_PUSH_ERROR_CODES } from '@trezor/network-solana/constants';

import { type SendState } from './sendFormReducer';
import {
    type PushSendFormTransactionThunkDeps,
    type PushSendFormTransactionThunkState,
    pushSendFormTransactionThunk,
} from './sendFormThunks';

// The runtime is reduced to the signature reader the recovery of an unconfirmed push calls.
jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: () =>
        Promise.resolve({ getTransactionSignature: (rawTx: string) => `signature(${rawTx})` }),
}));

const selectedAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const send: SendState = {
    drafts: {},
    serializedTx: { tx: '0xsigned', symbol: selectedAccount.symbol },
    precomposedTx: {
        type: 'final',
        totalSpent: '1000',
        fee: '100',
        feePerByte: '1',
        bytes: 100,
        inputs: [],
        outputs: [],
        outputsPermutation: [],
    },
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
