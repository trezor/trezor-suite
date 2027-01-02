import { type AnalyticsDep, events } from '@suite-common/analytics';
import { deviceInitialState } from '@suite-common/device';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import {
    type ComposeYieldUnwrapTransactionThunkState,
    type YieldFlowDisplayToken,
    transactionsActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { asGetter } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import {
    PUSH_TRANSACTION_FAILED_CAUSE,
    type SendEarnTransactionDeps,
    type SendEarnTransactionState,
} from './earnTransaction';
import { submitUnwrapNativeTokenThunk } from './unwrapNativeTokenThunks';

const mockComposeYieldUnwrapTransactionThunk = jest.fn();
const mockOpenDeferredModal = jest.fn();
const mockSendEarnTransaction = jest.fn();

const mockSentResult = (txid: string) => ({
    status: 'sent' as const,
    txid,
    fee: '31500000000',
    nonce: 7,
});
const mockCancelledResult = { status: 'cancelled' as const, stage: 'signing' as const };

type UnwrapNativeTokenThunkDeps = SendEarnTransactionDeps & WithServices<AnalyticsDep>;
type UnwrapNativeTokenThunkState = ComposeYieldUnwrapTransactionThunkState &
    SendEarnTransactionState;

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    composeYieldUnwrapTransactionThunk: (payload: unknown) =>
        mockComposeYieldUnwrapTransactionThunk(payload),
}));

jest.mock('@suite/modal', () => ({
    openDeferredModal: (payload: unknown) => mockOpenDeferredModal(payload),
}));

jest.mock('./earnTransaction', () => ({
    ...jest.requireActual('./earnTransaction'),
    sendEarnTransaction: (payload: unknown) => mockSendEarnTransaction(payload),
}));

jest.mock('./stablecoin-yield/signingHelpers', () => ({
    ...jest.requireActual('./stablecoin-yield/signingHelpers'),
    getYieldSubmitErrorAnalyticsMessage: jest.fn(() => 'submit-failed'),
}));

const ethSymbol = asNetworkSymbol('eth');
const account = mockWalletAccount({ symbol: ethSymbol }) as Account;

const token: YieldFlowDisplayToken & { contractAddress: string } = {
    networkSymbol: ethSymbol,
    symbol: 'WETH',
    decimals: 18,
    contractAddress: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
};

const buildStore = (report?: jest.Mock) =>
    createTestCompositionRoot<UnwrapNativeTokenThunkDeps, UnwrapNativeTokenThunkState>({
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
    }).services.store;

const dispatchUnwrap = async (report: jest.Mock) => {
    const store = buildStore(report);
    await store
        .dispatch(submitUnwrapNativeTokenThunk({ account, token, unwrapAmount: '1' }))
        .unwrap();

    return store;
};

describe('submitUnwrapNativeTokenThunk', () => {
    it('reports an unexpected compose failure without exposing its message', async () => {
        const report = jest.fn();
        mockComposeYieldUnwrapTransactionThunk.mockImplementation(() => () => ({
            unwrap: () => Promise.reject(new Error('private-compose-details')),
        }));

        await dispatchUnwrap(report);

        expect(report).toHaveBeenCalledWith({
            type: 'yield/unwrap',
            payload: expect.objectContaining({
                type: 'error',
                errorMessage: 'submit-failed',
            }),
        });
        expect(JSON.stringify(report.mock.calls)).not.toContain('private-compose-details');
    });

    it('shows the reason in the toast when composing throws', async () => {
        mockComposeYieldUnwrapTransactionThunk.mockImplementation(
            jest.requireActual('@suite-common/wallet-core').composeYieldUnwrapTransactionThunk,
        );
        const store = buildStore(jest.fn());

        await store
            .dispatch(submitUnwrapNativeTokenThunk({ account, token, unwrapAmount: '-1' }))
            .unwrap();

        expect(store.getActions().filter(notificationsActions.addToast.match)).toEqual([
            expect.objectContaining({
                payload: expect.objectContaining({
                    type: 'sign-tx-error',
                    error: 'Failed to encode WETH withdraw calldata: NEGATIVE_AMOUNT',
                }),
            }),
        ]);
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

        await dispatchUnwrap(jest.fn());

        expect(mockSendEarnTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                txType: 'yield',
                simulation: expect.objectContaining({ selectedFee: null, selectedFeeLevel: 'low' }),
            }),
        );
    });

    it.each(['signing', 'review'] as const)('reports a cancellation at %s', async stage => {
        const report = jest.fn();
        mockSendEarnTransaction.mockResolvedValue({ status: 'cancelled', stage });
        mockOpenDeferredModal.mockImplementation(
            () => () =>
                Promise.resolve({
                    value: true,
                    resolve: jest.fn(),
                    selectedFee: null,
                    selectedFeeLevel: 'normal',
                }),
        );
        const store = await dispatchUnwrap(report);
        expect(
            store.getActions().filter(transactionsActions.transactionBroadcastStatus.match),
        ).toEqual([]);
        expect(report).toHaveBeenCalledWith({
            type: 'transaction/cancel',
            payload: { txType: 'yield', networkSymbol: 'eth', stage },
        });
        expect(report).not.toHaveBeenCalledWith(
            expect.objectContaining({ payload: expect.objectContaining({ type: 'error' }) }),
        );
    });

    beforeAll(() => {
        // The thunk logs every caught failure; the expected ones would clutter the test output.
        jest.spyOn(console, 'error').mockImplementation();
    });

    beforeEach(() => {
        jest.clearAllMocks();
        mockComposeYieldUnwrapTransactionThunk.mockImplementation(() => () => ({
            unwrap: () =>
                Promise.resolve({
                    type: 'action-ready',
                    unsignedTransaction: '{}',
                }),
        }));
        mockOpenDeferredModal.mockImplementation(() => () => Promise.resolve({ value: false }));
        mockSendEarnTransaction.mockResolvedValue(mockCancelledResult);
    });

    it('uses the shared unwrap composition from wallet-core', async () => {
        await dispatchUnwrap(jest.fn());

        expect(mockComposeYieldUnwrapTransactionThunk).toHaveBeenCalledWith({
            account,
            token,
            unwrapAmount: '1',
        });
        expect(mockOpenDeferredModal).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'earn-tx-simulation',
                data: expect.objectContaining({ flow: 'unwrap' }),
            }),
        );
    });

    it('returns the txid, fee and signed nonce of the broadcast transaction', async () => {
        const store = buildStore(jest.fn());
        mockOpenDeferredModal.mockImplementation(
            () => () => Promise.resolve({ value: true, resolve: jest.fn() }),
        );
        mockSendEarnTransaction.mockResolvedValue(mockSentResult('0xunwrap'));

        await expect(
            store
                .dispatch(submitUnwrapNativeTokenThunk({ account, token, unwrapAmount: '1.5' }))
                .unwrap(),
        ).resolves.toEqual({ txid: '0xunwrap', fee: '31500000000', nonce: 7 });
    });

    it('shows an unwrap toast displaying both the wrapped and native assets', async () => {
        const store = buildStore(jest.fn());
        mockOpenDeferredModal.mockImplementation(
            () => () => Promise.resolve({ value: true, resolve: jest.fn() }),
        );
        mockSendEarnTransaction.mockResolvedValue(mockSentResult('0xunwrap'));

        await store
            .dispatch(submitUnwrapNativeTokenThunk({ account, token, unwrapAmount: '1.5' }))
            .unwrap();

        const unwrapToast = store
            .getActions()
            .filter(notificationsActions.addToast.match)
            .find(action => action.payload.type === 'tx-unwrap');

        expect(unwrapToast?.payload).toMatchObject({
            type: 'tx-unwrap',
            txid: '0xunwrap',
            metadata: {
                send: {
                    symbol: account.symbol,
                    displaySymbol: token.symbol,
                    contractAddress: token.contractAddress,
                    amount: '1.5',
                },
                receive: {
                    symbol: account.symbol,
                    displaySymbol: getNetworkDisplaySymbol(account.symbol),
                    amount: '1.5',
                },
            },
        });
    });

    it('omits standalone unwrap analytics during redeem', async () => {
        const report = jest.fn();
        mockOpenDeferredModal.mockImplementation(
            () => () => Promise.resolve({ value: true, resolve: jest.fn() }),
        );
        mockSendEarnTransaction.mockResolvedValue(mockSentResult('0xunwrap'));

        await buildStore(report)
            .dispatch(
                submitUnwrapNativeTokenThunk({
                    account,
                    token,
                    unwrapAmount: '1',
                    yieldFlow: { operation: 'redeem' },
                }),
            )
            .unwrap();

        expect(report).not.toHaveBeenCalledWith(
            expect.objectContaining({ type: events.yieldUnwrapEvent.name }),
        );
    });

    describe('in-flow failure analytics', () => {
        const yieldFlow = {
            operation: 'redeem',
            vaultId: 'vault-1',
        } as const;

        const dispatchInFlowUnwrap = (report: jest.Mock) =>
            buildStore(report)
                .dispatch(
                    submitUnwrapNativeTokenThunk({
                        account,
                        token,
                        unwrapAmount: '1',
                        yieldFlow,
                    }),
                )
                .unwrap();

        const expectWithdrawError = (report: jest.Mock, errorMessage: string) => {
            expect(report).toHaveBeenCalledWith({
                type: events.yieldWithdrawEvent.name,
                payload: {
                    type: 'error',
                    action: 'continue',
                    operation: 'redeem',
                    networkSymbol: 'eth',
                    vaultId: 'vault-1',
                    errorMessage,
                },
            });
            expect(report).not.toHaveBeenCalledWith(
                expect.objectContaining({ type: events.yieldUnwrapEvent.name }),
            );
        };

        it('reports a compose failure on the withdraw event', async () => {
            const report = jest.fn();
            mockComposeYieldUnwrapTransactionThunk.mockImplementation(() => () => ({
                unwrap: () => Promise.resolve({ type: 'error', reason: 'fee-estimation-failed' }),
            }));

            await dispatchInFlowUnwrap(report);

            expectWithdrawError(report, 'unwrap-fee-estimation-failed');
        });

        it('reports a device rejection as cancellation without a withdraw error', async () => {
            const report = jest.fn();
            mockOpenDeferredModal.mockImplementation(
                () => () =>
                    Promise.resolve({
                        value: true,
                        resolve: jest.fn(),
                        selectedFee: null,
                        selectedFeeLevel: 'normal',
                    }),
            );
            mockSendEarnTransaction.mockResolvedValue(mockCancelledResult);

            await dispatchInFlowUnwrap(report);

            expect(report).toHaveBeenCalledWith({
                type: 'transaction/cancel',
                payload: { txType: 'yield', networkSymbol: 'eth', stage: 'signing' },
            });
            expect(report).not.toHaveBeenCalledWith(
                expect.objectContaining({ payload: expect.objectContaining({ type: 'error' }) }),
            );
        });

        it('reports a thrown signing failure on the withdraw event', async () => {
            const report = jest.fn();
            mockOpenDeferredModal.mockImplementation(
                () => () =>
                    Promise.resolve({
                        value: true,
                        resolve: jest.fn(),
                        selectedFee: null,
                        selectedFeeLevel: 'normal',
                    }),
            );
            mockSendEarnTransaction.mockRejectedValue(new Error('boom'));

            await dispatchInFlowUnwrap(report);

            expectWithdrawError(report, 'unwrap-submit-failed');
        });

        it('reports no withdraw error once the unwrap is broadcast', async () => {
            const report = jest.fn();
            mockOpenDeferredModal.mockImplementation(
                () => () =>
                    Promise.resolve({
                        value: true,
                        resolve: jest.fn(),
                        selectedFee: null,
                        selectedFeeLevel: 'normal',
                    }),
            );
            mockSendEarnTransaction.mockResolvedValue(mockSentResult('0xunwrap'));

            await dispatchInFlowUnwrap(report);

            expect(report).not.toHaveBeenCalledWith(
                expect.objectContaining({ type: events.yieldWithdrawEvent.name }),
            );
        });
    });

    it('reports the tx-simulation-modal cancel', async () => {
        const report = jest.fn();

        await dispatchUnwrap(report);

        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({
                type: events.yieldUnwrapEvent.name,
                payload: expect.objectContaining({
                    type: 'tx-simulation-modal',
                    action: 'cancel',
                    networkSymbol: 'eth',
                }),
            }),
        );
    });

    it('aborts without reporting when the simulation modal is torn down', async () => {
        const report = jest.fn();
        mockOpenDeferredModal.mockImplementation(() => () => Promise.resolve(undefined));

        await dispatchUnwrap(report);

        expect(mockSendEarnTransaction).not.toHaveBeenCalled();
        expect(report).not.toHaveBeenCalled();
    });

    it('reports an error carrying the compose reason when composition fails', async () => {
        const report = jest.fn();
        mockComposeYieldUnwrapTransactionThunk.mockImplementation(() => () => ({
            unwrap: () => Promise.resolve({ type: 'error', reason: 'fee-estimation-failed' }),
        }));

        await dispatchUnwrap(report);

        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({
                type: events.yieldUnwrapEvent.name,
                payload: expect.objectContaining({
                    type: 'error',
                    errorMessage: 'fee-estimation-failed',
                }),
            }),
        );
    });

    it('reports simulation continue and cancellation without an error when signing is cancelled', async () => {
        const report = jest.fn();
        mockOpenDeferredModal.mockImplementation(
            () => () =>
                Promise.resolve({
                    value: true,
                    resolve: jest.fn(),
                    selectedFee: null,
                    selectedFeeLevel: 'normal',
                }),
        );

        await dispatchUnwrap(report);

        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({
                type: events.yieldUnwrapEvent.name,
                payload: expect.objectContaining({
                    type: 'tx-simulation-modal',
                    action: 'continue',
                }),
            }),
        );
        expect(report).not.toHaveBeenCalledWith(
            expect.objectContaining({
                type: events.yieldUnwrapEvent.name,
                payload: expect.objectContaining({
                    type: 'error',
                    errorMessage: 'submit-failed',
                }),
            }),
        );
    });

    it('reports the sent event when the transaction is broadcast', async () => {
        const report = jest.fn();
        mockOpenDeferredModal.mockImplementation(
            () => () =>
                Promise.resolve({
                    value: true,
                    resolve: jest.fn(),
                    selectedFee: null,
                    selectedFeeLevel: 'normal',
                }),
        );
        mockSendEarnTransaction.mockResolvedValue(mockSentResult('0xabc'));

        const store = await dispatchUnwrap(report);
        expect(
            store
                .getActions()
                .filter(transactionsActions.transactionBroadcastStatus.match)
                .map(action => action.payload),
        ).toEqual([{ account, flow: 'unwrap', status: 'success', txid: '0xabc' }]);

        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({
                type: events.yieldUnwrapEvent.name,
                payload: expect.objectContaining({
                    type: 'sent',
                    action: 'continue',
                    networkSymbol: 'eth',
                }),
            }),
        );
    });

    it('shows the backend detail in a broadcast error toast when the push fails', async () => {
        mockOpenDeferredModal.mockImplementation(
            () => () => Promise.resolve({ value: true, resolve: jest.fn() }),
        );
        mockSendEarnTransaction.mockRejectedValue(
            new Error('push failed', { cause: PUSH_TRANSACTION_FAILED_CAUSE }),
        );

        const store = await dispatchUnwrap(jest.fn());

        expect(store.getActions().filter(notificationsActions.addToast.match)).toEqual([
            expect.objectContaining({
                payload: expect.objectContaining({
                    type: 'broadcast-tx-error',
                    error: 'push failed',
                }),
            }),
        ]);
    });
});
