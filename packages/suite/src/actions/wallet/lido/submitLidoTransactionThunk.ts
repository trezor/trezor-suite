import {
    type ModalRootState,
    closeModal,
    openDeferredModal,
    preserveModal,
    selectIsDeviceInteractionModalActive,
    selectIsTransactionReviewActive,
    selectUserContextModalPayload,
} from '@suite/modal';
import { selectSelectedDevice } from '@suite-common/device';
import {
    type BroadcastStakingStepThunkDeps,
    type BroadcastStakingStepThunkState,
    type ComposeStakingStepThunkDeps,
    type ComposeStakingStepThunkState,
    type SignStakingStepThunkDeps,
    type SignStakingStepThunkState,
    type StakingSigningAttempt,
    broadcastStakingStepThunk,
    cancelStakingStepThunk,
    composeStakingStepThunk,
    discardStakingSessionThunk,
    getStakingCurrentStep,
    getStakingSessionKey,
    planStakingOperationThunk,
    selectStakingCurrentStep,
    selectStakingSession,
    signStakingStepThunk,
} from '@suite-common/earn-staking';
import {
    type StakingOperationOptions,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    type LidoTransactionKind,
    ethereumGetCurrentNonceThunk,
    selectAccountTransactions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { createThunk } from '@trezor/redux-utils';

import { findLidoSignedTransaction } from '#src/selectors/wallet/lidoSelectors';
import {
    LIDO_STEP_BY_KIND,
    getLidoFeeSelection,
    getLidoOperation,
    getLidoProductId,
    getLidoReviewTransaction,
} from '#src/utils/wallet/lido';

import { openEarnTransactionSimulationThunk } from '../earnTransaction';

export type LidoTransactionInput = {
    // Base units of ETH for a stake or claim, wstETH for an approval or request.
    amount: string;
    options?: StakingOperationOptions;
};

type SubmitLidoTransactionPayload = LidoTransactionInput & {
    account: Account;
    kind: LidoTransactionKind;
};

export type SubmitLidoTransactionFailureReason =
    'fee-estimation-failed' | 'insufficient-balance' | 'broadcast' | 'unknown';

type SubmitLidoTransactionResult =
    | { status: 'sent'; txid: string; nonce: number; sessionId: string }
    | { status: 'cancelled' }
    | { status: 'failed'; reason: SubmitLidoTransactionFailureReason };

const cancelled = { status: 'cancelled' } as const;
const failed = { status: 'failed', reason: 'unknown' } as const;
const feeError = { status: 'failed', reason: 'fee-estimation-failed' } as const;

type SubmitLidoTransactionThunkState = ModalRootState &
    ComposeStakingStepThunkState &
    SignStakingStepThunkState &
    BroadcastStakingStepThunkState;

type SubmitLidoTransactionThunkDeps = ComposeStakingStepThunkDeps &
    SignStakingStepThunkDeps &
    BroadcastStakingStepThunkDeps;

export const submitLidoTransactionThunk = createThunk<
    SubmitLidoTransactionResult,
    SubmitLidoTransactionPayload,
    { state: SubmitLidoTransactionThunkState; extra: SubmitLidoTransactionThunkDeps }
>(
    '@wallet/lido/submitTransaction',
    async ({ account, kind, amount, options = {} }, { dispatch, getState, signal }) => {
        const device = selectSelectedDevice(getState());
        if (!device?.path || account.networkType !== 'ethereum') return failed;

        const operation = getLidoOperation(kind);
        const productId = getLidoProductId(account.symbol);
        const accountKey = account.key;
        const sessionKey = getStakingSessionKey({ accountKey, productId, operation });
        const stepKind = LIDO_STEP_BY_KIND[kind];

        const reviewAndBroadcast = async (
            attempt: StakingSigningAttempt,
            nonce: string,
        ): Promise<SubmitLidoTransactionResult> => {
            const decision = dispatch(
                openDeferredModal(
                    { type: 'review-transaction', stakingSessionKey: sessionKey },
                    { devicePath: device.path, cancelWith: false },
                ),
            );

            const cancelReview = () => {
                const modal = selectUserContextModalPayload(getState());
                if (modal?.type === 'review-transaction' && modal.decision.promise === decision) {
                    modal.decision.resolve(false);
                }
            };
            signal.addEventListener('abort', cancelReview, { once: true });

            try {
                if (!(await decision) || signal.aborted) {
                    await dispatch(cancelStakingStepThunk({ sessionKey, attempt }));

                    return cancelled;
                }

                const sent = await dispatch(broadcastStakingStepThunk({ sessionKey, attempt }));

                return broadcastStakingStepThunk.fulfilled.match(sent)
                    ? {
                          status: 'sent',
                          txid: sent.payload.txid,
                          nonce: Number(nonce),
                          sessionId: attempt.sessionId,
                      }
                    : { status: 'failed', reason: 'broadcast' };
            } finally {
                signal.removeEventListener('abort', cancelReview);
                if (selectIsTransactionReviewActive(getState(), decision)) dispatch(closeModal());
            }
        };

        // An approval changes the allowance, not the withdrawal the user requested. Reuse its
        // next step only while the amount and split still match the form.
        const planKey = JSON.stringify([
            amount,
            options.wstETHAmounts,
            options.requestIds,
            options.hints,
        ]);
        const previous = selectStakingSession(getState(), sessionKey);
        const current = previous && getStakingCurrentStep(previous);
        const matches = previous?.planKey === planKey && current?.kind === stepKind;

        if (
            current?.status === 'signed' &&
            current.error?.kind === 'broadcast-failed' &&
            matches &&
            current.details?.kind === 'ethereum'
        ) {
            if (
                findLidoSignedTransaction(
                    selectAccountTransactions(getState(), accountKey),
                    current,
                )
            ) {
                await dispatch(discardStakingSessionThunk({ sessionKey, sessionId: previous.id }));

                return cancelled;
            }

            return reviewAndBroadcast(
                { sessionId: previous.id, stepId: current.id, attemptId: current.attemptId },
                current.details.nonce,
            );
        }

        const resume = matches && (current.status === 'pending' || current.status === 'composed');
        let sessionId;
        if (resume) {
            sessionId = previous.id;
        } else {
            if (
                previous &&
                current &&
                (current.status === 'pending' ||
                    current.status === 'composed' ||
                    (current.status === 'signed' && current.error?.kind === 'broadcast-failed'))
            ) {
                await dispatch(discardStakingSessionThunk({ sessionKey, sessionId: previous.id }));
            }

            const planned = await dispatch(
                planStakingOperationThunk({
                    accountKey,
                    productId,
                    operation,
                    amount: operation === 'withdraw' ? null : stakingAmountSchema.parse(amount),
                    options,
                    planKey,
                }),
            );

            if (!planStakingOperationThunk.fulfilled.match(planned)) return failed;
            sessionId = planned.meta.sessionId;
        }

        const step = selectStakingCurrentStep(getState(), sessionKey);
        if (signal.aborted || step?.kind !== stepKind) return cancelled;

        const composed = await dispatch(composeStakingStepThunk({ sessionKey }));
        if (!composeStakingStepThunk.fulfilled.match(composed)) return feeError;
        if (signal.aborted) return cancelled;

        // Simulation only needs a preview. The EVM kit resolves the signing nonce immediately
        // before calling Connect and reports that nonce to the transaction review.
        const { nonce } = await dispatch(
            ethereumGetCurrentNonceThunk({ selectedAccount: account, fetchConfirmedNonce: false }),
        ).unwrap();
        const unsignedTx = getLidoReviewTransaction({
            composed: composed.payload,
            feeLevel: composed.payload.feeLevels.normal?.type === 'final' ? 'normal' : 'low',
            from: account.descriptor,
            nonce,
        });

        if (!unsignedTx) return { status: 'failed', reason: 'insufficient-balance' };
        if (signal.aborted || selectStakingSession(getState(), sessionKey)?.id !== sessionId)
            return cancelled;

        const simulationData = { flow: 'staking', unsignedTx, account } as const;
        const simulation = dispatch(openEarnTransactionSimulationThunk(simulationData, device));
        const cancelSimulation = () => {
            const modal = selectUserContextModalPayload(getState());
            if (modal?.type === 'earn-tx-simulation' && modal.data === simulationData) {
                modal.decision.resolve({ value: false });
                dispatch(closeModal());
            }
        };
        signal.addEventListener('abort', cancelSimulation, { once: true });
        const selection = await simulation;
        signal.removeEventListener('abort', cancelSimulation);
        if (!selection?.value) return cancelled;

        try {
            if (!selection.selectedFee) return feeError;
            if (signal.aborted || selectStakingSession(getState(), sessionKey)?.id !== sessionId)
                return cancelled;

            const { feeLevel, customFee } = getLidoFeeSelection(
                composed.payload,
                selection.selectedFeeLevel,
                selection.selectedFee,
            );
            const quote = customFee
                ? await dispatch(composeStakingStepThunk({ sessionKey, customFee }))
                : composed;
            if (
                !composeStakingStepThunk.fulfilled.match(quote) ||
                quote.payload.feeLevels[feeLevel]?.type !== 'final'
            )
                return feeError;

            const modal = selectUserContextModalPayload(getState());
            if (
                signal.aborted ||
                modal?.type !== 'earn-tx-simulation' ||
                modal.data !== simulationData
            )
                return cancelled;

            dispatch(preserveModal());
            const signing = dispatch(
                signStakingStepThunk({
                    sessionKey,
                    sessionId,
                    stepId: step.id,
                    quoteId: quote.meta.requestId,
                    feeLevel,
                }),
            );
            const attempt = { sessionId, stepId: step.id, attemptId: signing.requestId };
            const cancelSigning = () =>
                void dispatch(cancelStakingStepThunk({ sessionKey, attempt }));
            signal.addEventListener('abort', cancelSigning, { once: true });
            selection.signal?.addEventListener('abort', cancelSigning, { once: true });
            const signed = await signing;
            selection.signal?.removeEventListener('abort', cancelSigning);
            signal.removeEventListener('abort', cancelSigning);

            if (signal.aborted || selection.signal?.aborted) return cancelled;
            if (!signStakingStepThunk.fulfilled.match(signed)) {
                if (selectIsDeviceInteractionModalActive(getState())) dispatch(closeModal());

                return signed.payload === 'cancelled' ? cancelled : failed;
            }

            if (signed.payload.details?.kind !== 'ethereum') {
                cancelSigning();

                return cancelled;
            }

            return await reviewAndBroadcast(signed.meta.attempt, signed.payload.details.nonce);
        } finally {
            selection.resolve();
            const modal = selectUserContextModalPayload(getState());
            if (modal?.type === 'earn-tx-simulation' && modal.data === simulationData) {
                dispatch(closeModal());
            }
        }
    },
);
