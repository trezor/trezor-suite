import { type ModalRootState, selectUserContextModalPayload } from '@suite/modal';
import { buildEarnTransactionReview } from '@suite-common/earn-stablecoin';
import {
    type StakingRootState,
    type StakingSession,
    type StakingSessionStep,
    getStakingCurrentStep,
    isStakingReviewStep,
    selectStakingReview,
    selectStakingSession,
    stakingSessionKeySchema,
} from '@suite-common/earn-staking';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type LidoTransactionKind,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { type FormState } from '@suite-common/wallet-types';
import { findTrackedEvmTransaction, isPending } from '@suite-common/wallet-utils';
import {
    WSTETH_DECIMALS,
    getEvmTransactionHash,
    getLidoDeployment,
} from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import {
    LIDO_STEP_BY_KIND,
    getLidoProductId,
    getLidoReviewTransaction,
} from '#src/utils/wallet/lido';

export type LidoReviewState = StakingRootState & AccountsRootState & ModalRootState;

// A failed broadcast keeps its signature for retry. Only show it when the user reopens that
// session, never in the device prompt or final review of another transaction.
const selectReviewSession = (state: LidoReviewState) => {
    const modal = selectUserContextModalPayload(state);
    if (modal?.type === 'review-transaction') {
        return modal.stakingSessionKey
            ? selectStakingSession(state, stakingSessionKeySchema.parse(modal.stakingSessionKey))
            : null;
    }

    const review = selectStakingReview(state);

    return review?.step.status === 'signing' ? review.session : null;
};

export const selectLidoReview = createWeakMapSelector(
    [
        selectReviewSession,
        (state: LidoReviewState) =>
            selectAccountByKey(state, selectReviewSession(state)?.accountKey),
    ],
    (session, account) => {
        if (!session || !account || session.plan.productId !== getLidoProductId(account.symbol))
            return null;

        const step = getStakingCurrentStep(session);
        const deployment = getLidoDeployment(account.symbol);

        if (!deployment || !step || !isStakingReviewStep(step) || step.details?.kind !== 'ethereum')
            return null;

        const { nonce } = step.details;
        const unsignedTransaction = getLidoReviewTransaction({
            composed: step.composed,
            feeLevel: step.feeLevel,
            from: account.descriptor,
            nonce,
        });

        if (!unsignedTransaction) return null;

        const token =
            step.kind === 'unstake' || step.kind === 'approve'
                ? {
                      contractAddress: deployment.wstETH,
                      decimals: WSTETH_DECIMALS,
                      symbol: 'wstETH',
                  }
                : {
                      decimals: getNetwork(account.symbol).decimals,
                      symbol: getNetworkDisplaySymbol(account.symbol),
                  };

        // Approving transfers nothing and claiming only receives ETH.
        const sent = step.kind === 'stake' || step.kind === 'unstake' ? session.plan.amount : null;
        const { formState, precomposedTransaction } = buildEarnTransactionReview({
            unsignedTransaction,
            amount: new BigNumber(sent ?? 0).shiftedBy(-token.decimals).toFixed(),
            token,
            selectedFeeLevel: step.feeLevel,
            symbol: account.symbol,
        });
        const precomposedForm: FormState = { ...formState, ethereumNonce: nonce, txType: 'stake' };

        return {
            account,
            sessionKey: session.key,
            attempt: { sessionId: session.id, stepId: step.id, attemptId: step.attemptId },
            precomposedForm,
            precomposedTx: precomposedTransaction,
            serializedTx:
                step.status === 'signing'
                    ? undefined
                    : { tx: step.signed.serializedTx, symbol: account.symbol },
        };
    },
);

export type LidoReview = NonNullable<ReturnType<typeof selectLidoReview>>;

// A push can reach the chain even when Suite never receives the response.
export const findLidoSignedTransaction = (
    transactions: WalletAccountTransaction[],
    step: StakingSessionStep,
) => {
    if (step.status !== 'signed' || step.error?.kind !== 'broadcast-failed') return undefined;

    const txid = getEvmTransactionHash(step.signed.serializedTx);

    return transactions.find(tx => tx.txid === txid);
};

type GetLidoStepTrackingParams = {
    session: StakingSession | null;
    kind: LidoTransactionKind;
    transactions: WalletAccountTransaction[];
    broadcast: { txid: string; sessionId?: string } | null;
};

export const getLidoStepTracking = ({
    session,
    kind,
    transactions,
    broadcast,
}: GetLidoStepTrackingParams) => {
    const step = session?.steps.find(candidate => candidate.kind === LIDO_STEP_BY_KIND[kind]);
    const recovered = step && findLidoSignedTransaction(transactions, step);
    const trackedStep =
        step &&
        'txid' in step &&
        (broadcast
            ? step.txid === broadcast.txid || session?.id === broadcast.sessionId
            : step.status === 'awaiting')
            ? step
            : null;

    // A replacement made outside Suite has no replacement event. Wait until our nonce
    // is mined before telling the engine which transaction won.
    const tracked =
        trackedStep?.status === 'awaiting'
            ? findTrackedEvmTransaction({
                  transactions,
                  txid: trackedStep.txid,
                  nonce: trackedStep.nonce,
              })
            : undefined;
    const replacement =
        trackedStep?.status === 'awaiting' &&
        tracked?.isReplacement &&
        !isPending(tracked.transaction) &&
        !trackedStep.replacements.some(tx => tx.txid === tracked.transaction.txid)
            ? tracked.transaction
            : undefined;

    return { trackedStep, recovered, replacement };
};
