import { closeModal } from '@suite/modal';
import { selectIsRegionRestricted } from '@suite/regions';
import { events } from '@suite-common/analytics';
import { deviceInitialState } from '@suite-common/device';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type YieldFlowResolvedData,
    transactionsActions,
    yieldActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { asGetter } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { PUSH_TRANSACTION_FAILED_CAUSE } from '../earnTransaction';
import {
    type SubmitYieldDepositThunkDeps,
    type SubmitYieldDepositThunkState,
    submitYieldDepositThunk,
} from './submitYieldDepositThunk';

const mockComposeYieldDepositTransactionThunk = jest.fn();
const mockOpenDeferredModal = jest.fn();
const mockSendEarnTransaction = jest.fn();

const mockSentResult = (txid: string) => ({ status: 'sent' as const, txid, fee: '31500000000' });

jest.mock('@suite/regions', () => ({ selectIsRegionRestricted: jest.fn() }));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    composeYieldDepositTransactionThunk: (payload: unknown) =>
        mockComposeYieldDepositTransactionThunk(payload),
}));

jest.mock('@suite/modal', () => ({
    ...jest.requireActual('@suite/modal'),
    openDeferredModal: (payload: unknown) => mockOpenDeferredModal(payload),
}));

jest.mock('../earnTransaction', () => ({
    ...jest.requireActual('../earnTransaction'),
    sendEarnTransaction: (payload: unknown) => mockSendEarnTransaction(payload),
}));

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') }) as Account;

const flowData = {
    account,
    vault: { id: 'vault-1' },
    token: {
        networkSymbol: 'eth',
        symbol: 'usdc',
        decimals: 6,
        contractAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
        balance: '100',
    },
    receiptToken: {
        networkSymbol: 'eth',
        symbol: 'musdc',
        decimals: 18,
        contractAddress: '0xd63070114470f685b75B74D60EEc7c1113d33a3D',
    },
} as unknown as YieldFlowResolvedData;

const dispatchDeposit = (report: jest.Mock) => {
    const { store } = createTestCompositionRoot<
        SubmitYieldDepositThunkDeps,
        SubmitYieldDepositThunkState
    >({
        preloadedState: {
            device: {
                ...deviceInitialState,
                selectedDevice: mockSuiteDevice({
                    path: 'owner',
                    state: { staticSessionId: account.deviceState },
                    connected: true,
                    available: true,
                }),
            },
        },
        services: () => ({
            analytics: mockAnalytics(report),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: asGetter(() => true),
            getTradedAccountKeys: asGetter(() => []),
        }),
    }).services;

    return store
        .dispatch(submitYieldDepositThunk({ flowKey: 'flow-1', flowData, amount: '100' }))
        .unwrap()
        .then(() => store);
};

describe('submitYieldDepositThunk', () => {
    it('reports an unexpected compose failure without exposing its message', async () => {
        const report = jest.fn();
        mockComposeYieldDepositTransactionThunk.mockImplementation(() => () => ({
            unwrap: () => Promise.reject(new Error('private-compose-details')),
        }));

        await dispatchDeposit(report);

        expect(report).toHaveBeenCalledWith({
            type: 'yield/deposit',
            payload: expect.objectContaining({
                type: 'error',
                errorMessage: 'submit-failed',
            }),
        });
        expect(JSON.stringify(report.mock.calls)).not.toContain('private-compose-details');
    });

    it.each(['fee-estimation-failed', 'missing-deposit-params', 'vault-chain-mismatch'] as const)(
        'reports the specific compose reason %s before simulation',
        async reason => {
            const report = jest.fn();
            mockComposeYieldDepositTransactionThunk.mockImplementation(() => () => ({
                unwrap: () => Promise.resolve({ type: 'error', reason }),
            }));

            await dispatchDeposit(report);

            expect(report).toHaveBeenCalledWith({
                type: 'yield/deposit',
                payload: {
                    type: 'error',
                    action: 'continue',
                    networkSymbol: 'eth',
                    vaultId: 'vault-1',
                    errorMessage: reason,
                },
            });
            expect(mockOpenDeferredModal).not.toHaveBeenCalled();
            expect(mockSendEarnTransaction).not.toHaveBeenCalled();
        },
    );

    beforeAll(() => {
        // The thunk logs every caught failure; the expected ones would clutter the test output.
        jest.spyOn(console, 'error').mockImplementation();
    });

    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(selectIsRegionRestricted).mockReturnValue(false);
        mockComposeYieldDepositTransactionThunk.mockImplementation(() => () => ({
            unwrap: () =>
                Promise.resolve({
                    type: 'action-ready',
                    unsignedTransaction: '{}',
                    receiptAmount: '99',
                }),
        }));
        mockOpenDeferredModal.mockImplementation(
            () => () =>
                Promise.resolve({
                    value: true,
                    resolve: jest.fn(),
                    selectedFee: null,
                    selectedFeeLevel: 'normal',
                }),
        );
        mockSendEarnTransaction.mockResolvedValue(mockSentResult('0xdeposit'));
    });

    it('closes the simulation without signing if a restriction arrives during review', async () => {
        const resolve = jest.fn();
        mockOpenDeferredModal.mockImplementation(() => () => {
            jest.mocked(selectIsRegionRestricted).mockReturnValue(true);

            return Promise.resolve({
                value: true,
                resolve,
                selectedFee: null,
                selectedFeeLevel: 'normal',
            });
        });

        const store = await dispatchDeposit(jest.fn());

        expect(mockSendEarnTransaction).not.toHaveBeenCalled();
        expect(resolve).toHaveBeenCalled();
        expect(store.getActions()).toContainEqual(closeModal());
    });

    it('passes the selected fee level from simulation to signing', async () => {
        mockOpenDeferredModal.mockImplementation(
            () => () =>
                Promise.resolve({
                    value: true,
                    resolve: jest.fn(),
                    selectedFee: null,
                    selectedFeeLevel: 'low',
                }),
        );

        await dispatchDeposit(jest.fn());

        expect(mockSendEarnTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                txType: 'yield',
                simulation: expect.objectContaining({ selectedFee: null, selectedFeeLevel: 'low' }),
            }),
        );
    });

    it('aborts without reporting when the simulation modal is torn down', async () => {
        const report = jest.fn();
        mockOpenDeferredModal.mockImplementation(() => () => Promise.resolve(undefined));

        await dispatchDeposit(report);

        expect(mockSendEarnTransaction).not.toHaveBeenCalled();
        expect(report).not.toHaveBeenCalled();
    });

    it('stores the broadcast transaction with its fee and submission time', async () => {
        const store = await dispatchDeposit(jest.fn());

        expect(
            store
                .getActions()
                .filter(transactionsActions.transactionBroadcastStatus.match)
                .map(action => action.payload),
        ).toEqual([
            {
                account,
                flow: 'yield-deposit',
                status: 'success',
                txid: '0xdeposit',
                isCancellation: false,
                isRbf: false,
            },
        ]);
        const pendingTxAction = store
            .getActions()
            .find(action => action.type === yieldActions.setPendingTx.type);

        expect(pendingTxAction?.payload).toMatchObject({
            flowType: 'deposit',
            flowKey: 'flow-1',
            receiptAmount: '99',
            tx: {
                type: 'deposit',
                txid: '0xdeposit',
                amount: '100',
                fee: '31500000000',
                submittedAt: expect.any(Number),
            },
        });

        const toast = store
            .getActions()
            .filter(notificationsActions.addToast.match)
            .find(action => action.payload.type === 'tx-yield-deposit');
        expect(toast?.payload).toMatchObject({ txid: '0xdeposit' });
    });

    it('registers a push failure without specific backend details', async () => {
        mockSendEarnTransaction.mockRejectedValue(
            new Error('private backend error', { cause: PUSH_TRANSACTION_FAILED_CAUSE }),
        );
        const store = await dispatchDeposit(jest.fn());
        expect(
            store
                .getActions()
                .filter(transactionsActions.transactionBroadcastStatus.match)
                .map(action => action.payload),
        ).toEqual([{ account, flow: 'yield-deposit', status: 'error' }]);
    });

    it('shows the backend detail in a broadcast error toast when the push fails', async () => {
        mockSendEarnTransaction.mockRejectedValue(
            new Error('push failed', { cause: PUSH_TRANSACTION_FAILED_CAUSE }),
        );
        const store = await dispatchDeposit(jest.fn());

        expect(
            store
                .getActions()
                .filter(notificationsActions.addToast.match)
                .map(action => action.payload),
        ).toEqual([expect.objectContaining({ type: 'broadcast-tx-error', error: 'push failed' })]);
        expect(
            store.getActions().find(action => action.type === yieldActions.setError.type)?.payload,
        ).toMatchObject({ error: 'TR_EARN_YIELD_ERROR_PUSH_FAILED' });
    });

    it('still reports submit-failed when the signing throws', async () => {
        const report = jest.fn();
        mockSendEarnTransaction.mockRejectedValue(new Error('boom'));

        const store = await dispatchDeposit(report);

        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({
                type: events.yieldDepositEvent.name,
                payload: expect.objectContaining({
                    type: 'error',
                    errorMessage: 'submit-failed',
                }),
            }),
        );
        expect(
            store.getActions().find(action => action.type === yieldActions.setError.type)?.payload,
        ).toMatchObject({ error: 'TR_EARN_YIELD_ERROR_GENERIC' });
    });

    it.each(['signing', 'review'] as const)('reports a cancellation at %s', async stage => {
        const report = jest.fn();
        mockSendEarnTransaction.mockResolvedValue({ status: 'cancelled', stage });
        const store = await dispatchDeposit(report);

        expect(report).toHaveBeenCalledWith({
            type: 'transaction/cancel',
            payload: { txType: 'yield', networkSymbol: 'eth', stage },
        });
        expect(report).not.toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ type: 'error' }) }),
        );
        expect(store.getActions().filter(yieldActions.setError.match)).toHaveLength(0);
        expect(store.getActions().filter(yieldActions.setPendingTx.match)).toHaveLength(0);
    });
});
