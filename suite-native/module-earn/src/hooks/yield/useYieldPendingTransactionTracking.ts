import { useEffect, useRef } from 'react';

import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import {
    type ReportYieldTransactionResolutionParams,
    type YieldFlowType,
    type YieldPendingTransactionState,
    type YieldWithdrawOperation,
    reportYieldTransactionResolution,
    useYieldPendingTxStatus,
    yieldActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type UseYieldPendingTransactionTrackingParams = {
    account: Account | null;
    flowKey: string | null;
    flowType: YieldFlowType;
    isScreenFocused?: boolean;
    onApprovalConfirmed?: () => void;
    onRevokeConfirmed?: () => void;
    pendingTransaction: YieldPendingTransactionState | undefined;
    vault?: YieldDtoV2 | null;
    waitForMerklToResolveClaim?: () => Promise<unknown>;
    withdrawOperation?: YieldWithdrawOperation;
};

export const useYieldPendingTransactionTracking = ({
    account,
    flowKey,
    onApprovalConfirmed,
    onRevokeConfirmed,
    flowType,
    isScreenFocused,
    pendingTransaction,
    vault,
    waitForMerklToResolveClaim,
    withdrawOperation,
}: UseYieldPendingTransactionTrackingParams) => {
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const pendingTxidRef = useRef(pendingTransaction?.txid);
    const claimCompletionTxidRef = useRef<string | null>(null);
    const accountSymbol = account?.symbol;

    const { status: pendingTxStatus, confirmedReceivedAmount } = useYieldPendingTxStatus({
        account,
        flowType,
        flowKey,
        pendingTransaction,
        assetToken: vault?.token,
        receiptToken: vault?.outputToken,
    });

    const isPendingTransactionUnresolved = pendingTxStatus === 'pending';

    // Snapshot of the still-unresolved transaction so the unmount cleanup can emit `leftPending`.
    const leftPendingSnapshotRef = useRef<Omit<
        ReportYieldTransactionResolutionParams,
        'analytics' | 'outcome'
    > | null>(null);
    leftPendingSnapshotRef.current =
        pendingTransaction && accountSymbol && isPendingTransactionUnresolved
            ? {
                  networkSymbol: accountSymbol,
                  pendingTransaction,
                  vault,
                  withdrawOperation,
              }
            : null;

    useEffect(
        () => () => {
            if (!leftPendingSnapshotRef.current) {
                return;
            }

            reportYieldTransactionResolution({
                ...leftPendingSnapshotRef.current,
                analytics,
                outcome: 'leftPending',
            });
        },
        [analytics],
    );

    useEffect(() => {
        pendingTxidRef.current = pendingTransaction?.txid;

        if (claimCompletionTxidRef.current !== pendingTransaction?.txid) {
            claimCompletionTxidRef.current = null;
        }
    }, [pendingTransaction?.txid]);

    useEffect(() => {
        if (!flowKey || !pendingTransaction || pendingTxStatus === null) {
            return;
        }

        const sessionParams = { flowType, flowKey };
        const reportResolution = (outcome: 'success' | 'error') => {
            if (!accountSymbol) {
                return;
            }

            reportYieldTransactionResolution({
                analytics,
                networkSymbol: accountSymbol,
                outcome,
                pendingTransaction,
                vault,
                withdrawOperation,
            });
        };

        if (pendingTxStatus === 'pending') {
            return;
        }

        if (pendingTxStatus === 'failed') {
            reportResolution('error');
            dispatch(yieldActions.transactionFailed(sessionParams));

            return;
        }

        if (pendingTransaction.type === 'wrap' || pendingTransaction.type === 'unwrap') {
            reportResolution('success');
            dispatch(
                yieldActions.resolveWrappedNativeStep({
                    ...sessionParams,
                    step: pendingTransaction.type,
                    amount: pendingTransaction.amount,
                }),
            );

            return;
        }

        if (pendingTransaction.type === 'revoke') {
            reportResolution('success');
            dispatch(yieldActions.revokeSuccess(sessionParams));
            dispatch(yieldActions.invalidateAllowance(sessionParams));

            if (isScreenFocused && onRevokeConfirmed) {
                onRevokeConfirmed();
            }

            return;
        }

        if (pendingTransaction.type === 'claim' && flowType === 'claim') {
            if (claimCompletionTxidRef.current === pendingTransaction.txid) {
                return;
            }

            claimCompletionTxidRef.current = pendingTransaction.txid;
            reportResolution('success');

            const completeClaimAction = async () => {
                try {
                    await waitForMerklToResolveClaim?.();
                } catch {
                    // Merkl can lag after on-chain success; the claim transaction is already confirmed.
                } finally {
                    if (pendingTxidRef.current === pendingTransaction.txid) {
                        dispatch(
                            yieldActions.completeAction({
                                ...sessionParams,
                                amount: pendingTransaction.amount,
                            }),
                        );
                    }
                }
            };

            void completeClaimAction();

            return;
        }

        if (pendingTransaction.type !== 'approve') {
            reportResolution('success');
            dispatch(
                yieldActions.completeAction({
                    ...sessionParams,
                    amount: pendingTransaction.amount,
                    ...(confirmedReceivedAmount !== null && {
                        receivedAmount: confirmedReceivedAmount,
                    }),
                }),
            );

            if (pendingTransaction.type === 'deposit') {
                dispatch(yieldActions.invalidateAllowance(sessionParams));
            }

            return;
        }

        reportResolution('success');
        dispatch(
            yieldActions.completeApproval({
                ...sessionParams,
                amount: pendingTransaction.amount,
            }),
        );
        dispatch(yieldActions.invalidateAllowance(sessionParams));

        if (isScreenFocused && onApprovalConfirmed) {
            onApprovalConfirmed();
        }
    }, [
        accountSymbol,
        analytics,
        confirmedReceivedAmount,
        dispatch,
        flowKey,
        flowType,
        isScreenFocused,
        onApprovalConfirmed,
        onRevokeConfirmed,
        pendingTransaction,
        pendingTxStatus,
        vault,
        waitForMerklToResolveClaim,
        withdrawOperation,
    ]);
};
