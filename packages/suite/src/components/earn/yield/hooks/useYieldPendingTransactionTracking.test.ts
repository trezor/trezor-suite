import { act } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { events } from '@suite-common/analytics';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    type YieldPendingTransactionState,
    type YieldRootState,
    getYieldSessionKey,
    initialStablecoinYieldState,
    selectYieldSession,
    yieldActions,
    yieldReducer,
} from '@suite-common/wallet-core';
import { mockYieldSessionState } from '@suite-common/wallet-core/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';

import { useYieldPendingTransactionTracking } from './useYieldPendingTransactionTracking';

const mockReport = jest.fn();
const mockGetPendingTxStatus = jest.fn<string | null, []>();
const mockGetConfirmedReceiptAmount = jest.fn<string | null, []>(() => null);

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    useYieldPendingTxStatus: () => ({
        status: mockGetPendingTxStatus(),
        confirmedReceivedAmount: mockGetConfirmedReceiptAmount(),
    }),
}));

const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

const SUBMITTED_AGO_MS = 60_000;
const PENDING_RECEIPT_ESTIMATE = '99.5';

const pendingDeposit = (): YieldPendingTransactionState => ({
    type: 'deposit',
    txid: '0xdeposit',
    amount: '100',
    fee: '31500000000',
    submittedAt: Date.now() - SUBMITTED_AGO_MS,
});

type TrackingOptions = Partial<Parameters<typeof useYieldPendingTransactionTracking>[0]>;

const renderTracking = (
    pendingTransaction: YieldPendingTransactionState,
    options: TrackingOptions = {},
    isWrappedNativeVault = false,
) => {
    const props = { account, flowType: 'deposit' as const, flowKey: 'flow-1', ...options };
    const { flowType, flowKey } = props;
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        YieldRootState
    >({
        preloadedState: {
            wallet: {
                stablecoinYield: {
                    ...initialStablecoinYieldState,
                    [flowType]: {
                        [getYieldSessionKey(flowKey)]: mockYieldSessionState({
                            isWrappedNativeVault,
                            withdrawOperation:
                                pendingTransaction.type === 'redeem' ? 'redeem' : 'withdraw',
                            action: {
                                pendingTransaction,
                                pendingReceiptAmount: PENDING_RECEIPT_ESTIMATE,
                            },
                        }),
                    },
                },
            },
        },
        reducer: (
            state = { wallet: { stablecoinYield: initialStablecoinYieldState } },
            action,
        ) => ({
            wallet: { stablecoinYield: yieldReducer(state.wallet.stablecoinYield, action) },
        }),
        services: () => ({ analytics: mockDesktopAnalytics(mockReport) }),
    });
    const { store } = services;
    const remount = () =>
        renderHookWithStoreProvider(() => useYieldPendingTransactionTracking(props), { services });
    const setPendingTransaction = (tx: YieldPendingTransactionState) =>
        store.dispatch(yieldActions.setPendingTx({ flowType, flowKey, tx }));
    const getCompletedReceiptAmount = () =>
        selectYieldSession(store.getState(), flowType, flowKey).result.completedReceivedAmount;

    return { ...remount(), store, remount, setPendingTransaction, getCompletedReceiptAmount };
};

const getReportedDurationMs = (type: string) =>
    mockReport.mock.calls.find(
        ([event]) => event.type === events.yieldDepositEvent.name && event.payload.type === type,
    )?.[0].payload.durationMs;

describe('useYieldPendingTransactionTracking', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('measures durationMs from the stored submittedAt, not from the mount time', () => {
        // The tx resolves right on mount — the mount-scoped ref would measure ~0 ms here, only the
        // stored submittedAt gives the real time since broadcast (it survives leaving the page).
        mockGetPendingTxStatus.mockReturnValue('confirmed');

        renderTracking(pendingDeposit());

        const durationMs = getReportedDurationMs('success');
        expect(durationMs).toBeGreaterThanOrEqual(SUBMITTED_AGO_MS);
        expect(durationMs).toBeLessThan(SUBMITTED_AGO_MS + 10_000);
    });

    it('measures the leftPending durationMs from the stored submittedAt on unmount', () => {
        mockGetPendingTxStatus.mockReturnValue('pending');

        const { unmount } = renderTracking(pendingDeposit());
        unmount();

        const durationMs = getReportedDurationMs('leftPending');
        expect(durationMs).toBeGreaterThanOrEqual(SUBMITTED_AGO_MS);
        expect(durationMs).toBeLessThan(SUBMITTED_AGO_MS + 10_000);
    });

    it('confirms a pending redemption and tracks Unwrap in the same withdrawal', () => {
        const flowType = 'withdraw';
        const flowKey = 'max-withdrawal';
        const redemption = { ...pendingDeposit(), type: 'redeem' as const };
        mockGetPendingTxStatus.mockReturnValue('confirmed');

        const { store, setPendingTransaction } = renderTracking(
            redemption,
            { flowType, flowKey },
            true,
        );

        expect(selectYieldSession(store.getState(), flowType, flowKey)).toMatchObject({
            step: 'unwrap',
            withdrawOperation: 'redeem',
            result: { completedReceivedAmount: '' },
        });
        expect(mockReport).toHaveBeenCalledWith({
            type: events.yieldWithdrawEvent.name,
            payload: expect.objectContaining({ type: 'success', operation: 'redeem' }),
        });

        act(() => setPendingTransaction({ ...redemption, type: 'unwrap', txid: '0xunwrap' }));

        expect(selectYieldSession(store.getState(), flowType, flowKey).step).toBe('complete');
        expect(mockReport).toHaveBeenCalledWith({
            type: events.yieldWithdrawEvent.name,
            payload: expect.objectContaining({ type: 'unwrap-success', operation: 'redeem' }),
        });
    });

    it('reports claim success once while Merkl is still catching up', () => {
        const claim = { ...pendingDeposit(), type: 'claim' as const };
        mockGetPendingTxStatus.mockReturnValue('confirmed');
        const waitForMerklToResolveClaim = () => new Promise(() => {});

        const { setPendingTransaction } = renderTracking(claim, {
            flowType: 'claim',
            waitForMerklToResolveClaim,
        });
        act(() => {
            setPendingTransaction({ ...claim });
        });

        expect(mockReport).toHaveBeenCalledTimes(1);
        expect(mockReport).toHaveBeenCalledWith({
            type: events.yieldClaimEvent.name,
            payload: {
                action: 'continue',
                type: 'success',
                networkSymbol: 'eth',
                durationMs: expect.any(Number),
            },
        });
    });

    it('completes a confirmed claim when Merkl refresh fails without reporting another success', async () => {
        mockGetPendingTxStatus.mockReturnValue('confirmed');
        const waitForMerklToResolveClaim = () => Promise.reject(new Error('Merkl unavailable'));
        const { store } = renderTracking(
            { ...pendingDeposit(), type: 'claim' },
            { flowType: 'claim', waitForMerklToResolveClaim },
        );

        await act(async () => {
            await Promise.resolve();
        });

        expect(mockReport).toHaveBeenCalledTimes(1);
        expect(store.getActions().filter(yieldActions.completeAction.match)).toHaveLength(1);
    });

    it('does not complete a newer claim when an older Merkl refresh finishes', async () => {
        const firstClaim = { ...pendingDeposit(), type: 'claim' as const, txid: 'first-claim' };
        mockGetPendingTxStatus.mockReturnValue('confirmed');
        let resolveMerkl: () => void = () => {};
        const merklPromise = new Promise<void>(resolve => {
            resolveMerkl = resolve;
        });
        const { setPendingTransaction, store } = renderTracking(firstClaim, {
            flowType: 'claim',
            waitForMerklToResolveClaim: () => merklPromise,
        });
        mockGetPendingTxStatus.mockReturnValue('pending');
        act(() => {
            setPendingTransaction({ ...firstClaim, txid: 'new-claim' });
        });

        await act(async () => {
            resolveMerkl();
            await merklPromise;
        });

        expect(mockReport).toHaveBeenCalledTimes(1);
        expect(store.getActions().filter(yieldActions.completeAction.match)).toHaveLength(0);
    });
});

it('does not repeat claim success when reopening the same flow while Merkl is still catching up', () => {
    mockReport.mockClear();
    const claim = {
        ...pendingDeposit(),
        type: 'claim' as const,
        txid: 'reopened-claim',
    };
    mockGetPendingTxStatus.mockReturnValue('confirmed');
    const { unmount, remount } = renderTracking(claim, {
        flowType: 'claim',
        waitForMerklToResolveClaim: () => new Promise(() => {}),
    });
    unmount();
    const reopened = remount();
    expect(mockReport).toHaveBeenCalledTimes(1);
    reopened.unmount();
});

it('does not let a Merkl refresh from an unmounted page complete a newer claim', async () => {
    mockReport.mockClear();
    const first = { ...pendingDeposit(), type: 'claim' as const, txid: 'unmounted-claim' };
    mockGetPendingTxStatus.mockReturnValue('confirmed');
    let resolveMerkl: () => void = () => {};
    const merkl = new Promise<void>(resolve => {
        resolveMerkl = resolve;
    });
    const { unmount, store, setPendingTransaction } = renderTracking(first, {
        flowType: 'claim',
        waitForMerklToResolveClaim: () => merkl,
    });
    unmount();
    setPendingTransaction({ ...first, txid: 'newer-claim' });
    await act(async () => {
        resolveMerkl();
        await merkl;
    });
    expect(store.getActions().filter(yieldActions.completeAction.match)).toHaveLength(0);
});

it('lets a reopened claim finish independently of the old page analytics deduplication', async () => {
    mockReport.mockClear();
    const claim = {
        ...pendingDeposit(),
        type: 'claim' as const,
        txid: 'reopened-completion-claim',
    };
    mockGetPendingTxStatus.mockReturnValue('confirmed');
    const waitForMerklToResolveClaim = jest
        .fn()
        .mockImplementationOnce(() => new Promise(() => {}))
        .mockResolvedValue(undefined);
    const { unmount, remount, store } = renderTracking(claim, {
        flowType: 'claim',
        waitForMerklToResolveClaim,
    });
    unmount();
    const reopened = remount();
    await act(async () => {
        await Promise.resolve();
    });

    expect(mockReport).toHaveBeenCalledTimes(1);
    expect(store.getActions().filter(yieldActions.completeAction.match)).toHaveLength(1);
    reopened.unmount();
});

it('completes a deposit with the receipt amount the confirmed transaction credited', () => {
    mockReport.mockClear();
    mockGetPendingTxStatus.mockReturnValue('confirmed');
    mockGetConfirmedReceiptAmount.mockReturnValueOnce('98.25');

    const { getCompletedReceiptAmount } = renderTracking(pendingDeposit());

    expect(getCompletedReceiptAmount()).toBe('98.25');
});
