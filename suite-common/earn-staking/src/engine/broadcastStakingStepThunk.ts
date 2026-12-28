import { type AnalyticsDep, events } from '@suite-common/analytics';
import { selectSelectedDevice } from '@suite-common/device';
import {
    type SignedStakingStep,
    type StakingBroadcastResult,
    type StakingPendingTransaction,
    stakingBroadcastResultSchema,
} from '@suite-common/earn-staking-common';
import {
    type MevProtectionRootState,
    selectIsMevProtectionFeatureEnabled,
} from '@suite-common/mev';
import type { QueryClientDep } from '@suite-common/react-query';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type BlockchainRootState,
    type FeesRootState,
    type WalletSettingsRootState,
    fetchAndUpdateAccountThunk,
    notifyEarnTransactionBroadcastThunk,
    selectAccountByKey,
    selectAccountTransactions,
    selectBlockchainHeightBySymbol,
    selectIsMevProtectionEnabled,
    selectRawNetworkFeeInfo,
    transactionsActions,
} from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { isSignedByAccount } from '@trezor/network-ethereum-suite-common';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import type { StakingDep } from '../stakingServices';
import { callStakingAdapter, warnStakingAdapterFailure } from './callStakingAdapter';
import { STAKING_ENGINE_ACTION_PREFIX } from './constants';
import { getEarnTransactionFlow } from './getEarnTransactionFlow';
import { getStakingStepParams } from './getStakingStepParams';
import type { StakingEngineRejection } from './stakingEngineRejection';
import { toPendingAccountTransaction } from './toPendingAccountTransaction';
import {
    type TrackStakingStepConfirmationThunkDeps,
    type TrackStakingStepConfirmationThunkState,
    trackStakingStepConfirmationThunk,
} from './trackStakingStepConfirmationThunk';
import { stakingActions } from '../state/stakingReducer';
import type { StakingSessionKey } from '../state/stakingSessionKey';
import {
    selectStakingStepContext,
    selectStakingStepStatus,
} from '../state/stakingSessionSelectors';
import { type StakingSigningAttempt, isStakingReviewStep } from '../state/stakingSessionStep';
import { transitionStakingStep } from '../state/stakingStepTransition';

const stakingBroadcastTxidSchema = stakingBroadcastResultSchema.pick({ txid: true });
const stakingBroadcastPendingTransactionSchema =
    stakingBroadcastResultSchema.shape.pendingTransaction;

type ParseBroadcastResultParams = {
    result: StakingBroadcastResult;
    stepId: string;
};

// The push is irreversible, so only a missing txid fails the step. A malformed placeholder is
// dropped with its issue paths, never its values; the backend reports the transaction anyway.
const parseBroadcastResult = ({
    result,
    stepId,
}: ParseBroadcastResultParams): StakingBroadcastResult => {
    const { txid } = stakingBroadcastTxidSchema.parse(result);

    const pendingTransaction = stakingBroadcastPendingTransactionSchema.safeParse(
        result.pendingTransaction,
    );

    if (!pendingTransaction.success) {
        const issues = pendingTransaction.error.issues
            .map(issue => `${issue.path.join('.')}:${issue.code}`)
            .join(', ');

        console.warn(`Staking step ${stepId} placeholder dropped: ${issues}`);
    }

    return {
        txid,
        pendingTransaction: pendingTransaction.success ? pendingTransaction.data : null,
    };
};

type GetSignedPlaceholderParams = {
    pendingTransaction: StakingPendingTransaction | null;
    signedStep: SignedStakingStep;
    descriptor: Account['descriptor'];
    stepId: string;
};

// The send form takes the next EVM nonce from the account's own pending transactions, so an EVM
// placeholder must be the account's, under the nonce it was signed with; any other is dropped.
const getSignedPlaceholder = ({
    pendingTransaction,
    signedStep,
    descriptor,
    stepId,
}: GetSignedPlaceholderParams): StakingPendingTransaction | null => {
    if (pendingTransaction === null || signedStep.details?.kind !== 'ethereum') {
        return pendingTransaction;
    }

    const isSignedPlaceholder =
        pendingTransaction.ethereumSpecific?.nonce === Number(signedStep.details.nonce) &&
        isSignedByAccount({ details: pendingTransaction.details, descriptor });

    if (!isSignedPlaceholder) {
        console.warn(`Staking step ${stepId} placeholder dropped: not the signed transaction`);

        return null;
    }

    return pendingTransaction;
};

type BroadcastStakingStepParams = {
    sessionKey: StakingSessionKey;
    attempt: StakingSigningAttempt;
};

export type BroadcastStakingStepThunkState = TrackStakingStepConfirmationThunkState &
    BlockchainRootState &
    FeesRootState &
    WalletSettingsRootState &
    MevProtectionRootState;

export type BroadcastStakingStepThunkDeps = WithServices<
    StakingDep & QueryClientDep & AnalyticsDep
> &
    TrackStakingStepConfirmationThunkDeps;

export const broadcastStakingStepThunk = createThunk<
    { txid: string },
    BroadcastStakingStepParams,
    {
        state: BroadcastStakingStepThunkState;
        extra: BroadcastStakingStepThunkDeps;
        rejectValue: StakingEngineRejection;
    }
>(
    `${STAKING_ENGINE_ACTION_PREFIX}/broadcastStakingStep`,
    async (
        { sessionKey, attempt: reviewedAttempt },
        { dispatch, getState, extra, rejectWithValue },
    ) => {
        const stepContext = selectStakingStepContext(getState(), sessionKey);

        if (!stepContext.success) {
            return rejectWithValue(stepContext.rejection);
        }

        const stepParams = getStakingStepParams({
            state: getState(),
            context: stepContext.context,
            queryClient: extra.services.queryClient,
        });

        if (stepParams === null) {
            return rejectWithValue('account-not-found');
        }

        const { session, step, account } = stepContext.context;
        const adapter = extra.services.staking.stakingProductRepository.get(session.plan.productId);

        const broadcastingStep = isStakingReviewStep(step)
            ? transitionStakingStep(step, { type: 'broadcasting', attemptId: step.attemptId })
            : null;

        if (broadcastingStep?.status !== 'broadcasting') {
            return rejectWithValue('step-not-ready');
        }

        if (
            reviewedAttempt.sessionId !== session.id ||
            reviewedAttempt.stepId !== step.id ||
            reviewedAttempt.attemptId !== broadcastingStep.attemptId
        ) {
            return rejectWithValue('attempt-superseded');
        }

        const attempt = { sessionKey, stepId: step.id, attemptId: broadcastingStep.attemptId };

        if (broadcastingStep.expiresAt !== null && broadcastingStep.expiresAt <= Date.now()) {
            dispatch(stakingActions.stepExpired(attempt));

            return rejectWithValue('step-expired');
        }

        dispatch(stakingActions.stepBroadcasting(attempt));

        if (selectStakingStepStatus(getState(), session, step.id) !== 'broadcasting') {
            return rejectWithValue('step-not-ready');
        }

        const flow = getEarnTransactionFlow({
            descriptor: adapter.descriptor,
            operation: session.plan.operation,
            step: stepParams.step,
        });

        const isMevProtectionEnabled =
            selectIsMevProtectionEnabled(getState()) &&
            selectIsMevProtectionFeatureEnabled(getState());

        // Parsed in production too: a result without a txid would otherwise leave the step
        // broadcasting.
        const broadcast = await callStakingAdapter(async () =>
            parseBroadcastResult({
                result: await adapter.broadcastStep({
                    ...stepParams,
                    composedStep: broadcastingStep.composed,
                    feeLevel: broadcastingStep.feeLevel,
                    signedStep: broadcastingStep.signed,
                    isMevProtectionEnabled,
                }),
                stepId: step.id,
            }),
        );

        if (!broadcast.success) {
            warnStakingAdapterFailure(`step ${step.id} broadcast`, broadcast);

            dispatch(
                stakingActions.stepBroadcastFailed({
                    ...attempt,
                    code: broadcast.code,
                    isAccountStale: broadcast.isAccountStale,
                }),
            );

            dispatch(
                transactionsActions.transactionBroadcastStatus({ account, flow, status: 'error' }),
            );

            dispatch(
                notificationsActions.addToast({
                    type: 'broadcast-tx-error',
                    error: broadcast.code ?? 'unknown',
                }),
            );

            dispatch(
                fetchAndUpdateAccountThunk({
                    accountKey: account.key,
                    ...(broadcast.isAccountStale ? { forceFullRefresh: true } : {}),
                }),
            );

            return rejectWithValue('adapter-failed');
        }

        const { txid } = broadcast.payload;

        const pendingTransaction = getSignedPlaceholder({
            pendingTransaction: broadcast.payload.pendingTransaction,
            signedStep: broadcastingStep.signed,
            descriptor: account.descriptor,
            stepId: step.id,
        });

        dispatch(stakingActions.stepBroadcast({ ...attempt, txid }));

        // The placeholder shows the operation until the backend reports the transaction; the
        // transactions reducer deduplicates by txid and drops it at its deadline. It is skipped
        // once the backend reported the transaction during the push, whose row the later
        // placeholder would replace, and for an account removed meanwhile.
        const currentAccount = selectAccountByKey(getState(), account.key);

        const isTransactionKnown = selectAccountTransactions(getState(), account.key).some(
            transaction => transaction.txid === txid,
        );

        if (pendingTransaction !== null && currentAccount !== null && !isTransactionKnown) {
            const rawFeeInfo = selectRawNetworkFeeInfo(getState(), account.symbol);

            try {
                dispatch(
                    transactionsActions.addTransaction({
                        account: currentAccount,
                        transactions: [
                            toPendingAccountTransaction({
                                pendingTransaction,
                                networkType: adapter.descriptor.networkType,
                                txid,
                                // The highest height known: the blockchain's is 0
                                // until it connects.
                                blockHeight: Math.max(
                                    selectBlockchainHeightBySymbol(getState(), account.symbol),
                                    rawFeeInfo?.blockHeight ?? 0,
                                ),
                                blockTime: rawFeeInfo?.blockTime ?? 0,
                                now: Date.now(),
                            }),
                        ],
                    }),
                );
            } catch (error) {
                const reason = error instanceof Error ? error.name : 'unknown error';

                console.warn(`Staking step ${step.id} placeholder not added: ${reason}`);
            }
        }

        // The push went out, so the broadcast is reported, but an account removed meanwhile gets
        // no Earn tracking and no toast.
        if (currentAccount === null) {
            extra.services.analytics.report({
                type: events.transactionBroadcastStatusEvent.name,
                payload: {
                    stage: 'broadcast',
                    status: 'success',
                    networkSymbol: account.symbol,
                    flow,
                    isCancellation: false,
                    isRbf: false,
                },
            });

            return { txid };
        }

        await dispatch(
            notifyEarnTransactionBroadcastThunk({
                account,
                device: selectSelectedDevice(getState()),
                txid,
                flow,
            }),
        );

        if (step.awaitConfirmation) {
            dispatch(trackStakingStepConfirmationThunk({ sessionKey, stepId: step.id }));
        } else {
            dispatch(fetchAndUpdateAccountThunk({ accountKey: account.key }));
        }

        return { txid };
    },
);
