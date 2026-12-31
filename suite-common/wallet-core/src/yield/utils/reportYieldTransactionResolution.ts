import { type AnalyticsDep, events } from '@suite-common/analytics';
import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { getApyBreakdown } from '@suite-common/wallet-utils';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';

import { type YieldPendingTransactionState, type YieldWithdrawOperation } from '../yieldTypes';

export type ReportYieldTransactionResolutionParams = AnalyticsDep & {
    networkSymbol: NetworkSymbol;
    outcome: 'success' | 'error' | 'leftPending';
    pendingTransaction: YieldPendingTransactionState;
    vault: YieldDtoV2 | null | undefined;
    /** The operation an unwrap belongs to. Other transactions carry theirs in their type. */
    withdrawOperation: YieldWithdrawOperation | undefined;
};

// A transaction can be resolved more than once. A confirmed claim stays pending in its session while
// Merkl catches up, so a page or screen opened again meanwhile resolves it too. On mobile, the
// approval screen from before a revoke stays open under the new one, and both follow the approval.
// Scoped to the app's analytics instance. Transaction identifiers stay local and are never part of
// event payloads.
const reportedTransactions = new WeakMap<AnalyticsDep['analytics'], Set<string>>();

/** Returns false if the transaction was already marked. */
const markAsReported = (analytics: AnalyticsDep['analytics'], transactionKey: string) => {
    const reported = reportedTransactions.get(analytics) ?? new Set<string>();
    const isFirstReport = !reported.has(transactionKey);

    reported.add(transactionKey);
    reportedTransactions.set(analytics, reported);

    return isFirstReport;
};

/**
 * Reports how a broadcast Yield transaction ended. Callers decide when. The success or error of a
 * transaction is reported once, `leftPending` with every call.
 */
export const reportYieldTransactionResolution = ({
    analytics,
    networkSymbol,
    outcome,
    pendingTransaction,
    vault,
    withdrawOperation,
}: ReportYieldTransactionResolutionParams) => {
    const { submittedAt, txid, type } = pendingTransaction;

    if (outcome !== 'leftPending' && !markAsReported(analytics, `${networkSymbol}:${txid}`)) {
        return;
    }

    const durationMs = submittedAt ? Date.now() - submittedAt : undefined;
    const errorMessage = outcome === 'error' ? { errorMessage: 'on-chain-failure' } : {};
    const wrappedNative = isWrappedNativeToken(networkSymbol, vault?.token.address);

    switch (type) {
        case 'approve':
        case 'revoke':
        case 'deposit':
        case 'wrap': {
            const successType = {
                approve: 'approve-success',
                revoke: 'revoke-success',
                deposit: 'success',
                wrap: 'wrap-success',
            } as const;

            const isDepositSuccess = type === 'deposit' && outcome === 'success';
            const apyBreakdown = isDepositSuccess
                ? getApyBreakdown(vault?.rewardRate?.components)
                : '';

            analytics.report({
                type: events.yieldDepositEvent.name,
                payload: {
                    action: 'continue',
                    type: outcome === 'success' ? successType[type] : outcome,
                    networkSymbol,
                    vaultId: vault?.id,
                    durationMs,
                    ...(apyBreakdown && { apyBreakdown }),
                    ...(isDepositSuccess && { wrappedNative }),
                    ...errorMessage,
                },
            });

            return;
        }
        case 'withdraw':
        case 'redeem': {
            const apyBreakdown =
                outcome === 'success' ? getApyBreakdown(vault?.rewardRate?.components) : '';

            analytics.report({
                type: events.yieldWithdrawEvent.name,
                payload: {
                    action: 'continue',
                    type: outcome,
                    operation: type,
                    networkSymbol,
                    vaultId: vault?.id,
                    durationMs,
                    ...(apyBreakdown && { apyBreakdown }),
                    ...(outcome === 'success' && { wrappedNative }),
                    ...errorMessage,
                },
            });

            return;
        }
        case 'unwrap': {
            analytics.report({
                type: events.yieldWithdrawEvent.name,
                payload: {
                    action: 'continue',
                    type: outcome === 'success' ? 'unwrap-success' : outcome,
                    operation: withdrawOperation,
                    networkSymbol,
                    vaultId: vault?.id,
                    durationMs,
                    ...errorMessage,
                },
            });

            return;
        }
        case 'claim': {
            analytics.report({
                type: events.yieldClaimEvent.name,
                payload: {
                    action: 'continue',
                    type: outcome,
                    networkSymbol,
                    durationMs,
                    ...errorMessage,
                },
            });

            return;
        }
        default:
            exhaustive(type);
    }
};
