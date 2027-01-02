import { useEffect } from 'react';

import { type DesktopAnalytics, injectDesktopAnalytics } from '@suite/analytics';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import {
    type YieldFlowType,
    isYieldActionForFlow,
    reportYieldTransactionResolution,
    selectYieldSession,
    useYieldPendingTxStatus,
    yieldActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { useCurrentRef } from '@trezor/react-utils';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

// Keep claim deduplication across page remounts while Merkl catches up, scoped to this app's
// analytics instance. Transaction identifiers stay local and are never part of event payloads.
const reportedClaimTransactions = new WeakMap<DesktopAnalytics, Set<string>>();

type UseYieldPendingTransactionTrackingProps = {
    account: Account;
    flowType: YieldFlowType;
    flowKey: string;
    waitForMerklToResolveClaim?: () => Promise<unknown>;
    vault?: YieldDtoV2 | null;
};

const stablePlaceholderPromise = () => Promise.resolve();

export const useYieldPendingTransactionTracking = ({
    account,
    flowType,
    flowKey,
    waitForMerklToResolveClaim = stablePlaceholderPromise,
    vault,
}: UseYieldPendingTransactionTrackingProps) => {
    const { analytics, dispatch, getState } = useServices(
        injectDesktopAnalytics,
        injectDispatch,
        injectGetState,
    );
    const {
        action: { pendingTransaction },
        withdrawOperation,
    } = useSelector(state => selectYieldSession(state, flowType, flowKey));
    const { status: pendingTxStatus, confirmedReceivedAmount } = useYieldPendingTxStatus({
        account,
        flowType,
        flowKey,
        pendingTransaction,
        assetToken: vault?.token,
        receiptToken: vault?.outputToken,
    });

    const isCurrentlyPending = pendingTxStatus === 'pending';

    // Snapshot latest values for the unmount-leftPending effect so we don't re-bind on every render.
    const latestRef = useCurrentRef({
        isCurrentlyPending,
        pendingTransaction,
        withdrawOperation,
        vault,
        networkSymbol: account.symbol,
    });

    useEffect(() => {
        if (!pendingTransaction || pendingTxStatus === null || pendingTxStatus === 'pending') {
            return;
        }

        let shouldReportResolution = true;

        if (
            pendingTransaction.type === 'claim' &&
            flowType === 'claim' &&
            pendingTxStatus === 'confirmed'
        ) {
            const claimKey = `${account.symbol}:${pendingTransaction.txid}`;
            const reported = reportedClaimTransactions.get(analytics) ?? new Set<string>();
            shouldReportResolution = !reported.has(claimKey);

            reported.add(claimKey);
            reportedClaimTransactions.set(analytics, reported);
        }

        const isFailed = pendingTxStatus === 'failed';

        if (shouldReportResolution) {
            reportYieldTransactionResolution({
                analytics,
                networkSymbol: account.symbol,
                outcome: isFailed ? 'error' : 'success',
                pendingTransaction,
                vault,
                withdrawOperation,
            });
        }

        if (isFailed) {
            dispatch(yieldActions.transactionFailed({ flowType, flowKey }));

            return;
        }

        if (pendingTransaction.type === 'revoke') {
            dispatch(yieldActions.revokeSuccess({ flowType, flowKey }));
            dispatch(yieldActions.invalidateAllowance({ flowType, flowKey }));

            return;
        }

        if (pendingTransaction.type === 'approve') {
            dispatch(
                yieldActions.completeApproval({
                    flowType,
                    flowKey,
                    amount: pendingTransaction.amount,
                }),
            );
            dispatch(yieldActions.invalidateAllowance({ flowType, flowKey }));

            return;
        }

        if (pendingTransaction.type === 'wrap' || pendingTransaction.type === 'unwrap') {
            dispatch(
                yieldActions.resolveWrappedNativeStep({
                    flowType,
                    flowKey,
                    step: pendingTransaction.type,
                    amount: pendingTransaction.amount,
                }),
            );

            return;
        }

        if (isYieldActionForFlow(pendingTransaction.type, flowType)) {
            const completeAction = () => {
                dispatch(
                    yieldActions.completeAction({
                        flowType,
                        flowKey,
                        amount: pendingTransaction.amount,
                        ...(confirmedReceivedAmount !== null && {
                            receivedAmount: confirmedReceivedAmount,
                        }),
                    }),
                );
            };

            if (flowType !== 'claim') {
                completeAction();

                return;
            }

            const completeClaimAction = async () => {
                try {
                    await waitForMerklToResolveClaim();
                } catch {
                    // Merkl can lag behind an already confirmed claim transaction.
                } finally {
                    const currentPending = selectYieldSession(getState(), flowType, flowKey).action
                        .pendingTransaction;
                    if (currentPending?.txid === pendingTransaction.txid) {
                        completeAction();
                    }
                }
            };

            void completeClaimAction();

            return;
        }

        dispatch(yieldActions.resetSession({ flowType, flowKey }));
    }, [
        flowKey,
        flowType,
        pendingTransaction,
        pendingTxStatus,
        confirmedReceivedAmount,
        dispatch,
        analytics,
        account.symbol,
        vault,
        waitForMerklToResolveClaim,
        getState,
        withdrawOperation,
    ]);

    // Emit `leftPending` if the component unmounts while a tx is still unresolved.
    useEffect(
        () => () => {
            const snapshot = latestRef.current;
            if (!snapshot.isCurrentlyPending || !snapshot.pendingTransaction) return;

            reportYieldTransactionResolution({
                analytics,
                networkSymbol: snapshot.networkSymbol,
                outcome: 'leftPending',
                pendingTransaction: snapshot.pendingTransaction,
                vault: snapshot.vault,
                withdrawOperation: snapshot.withdrawOperation,
            });
        },
        [analytics, latestRef],
    );
};
