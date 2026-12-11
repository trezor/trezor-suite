import { selectSelectedDevice } from '@suite-common/device';
import { stakingBroadcastResultSchema } from '@suite-common/earn-staking-common';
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
    selectBlockchainHeightBySymbol,
    selectIsMevProtectionEnabled,
    selectRawNetworkFeeInfo,
    transactionsActions,
} from '@suite-common/wallet-core';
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
import { isStakingReviewStep } from '../state/stakingSessionStep';
import { transitionStakingStep } from '../state/stakingStepTransition';

type BroadcastStakingStepParams = {
    sessionKey: StakingSessionKey;
};

export type BroadcastStakingStepThunkState = TrackStakingStepConfirmationThunkState &
    BlockchainRootState &
    FeesRootState &
    WalletSettingsRootState &
    MevProtectionRootState;

export type BroadcastStakingStepThunkDeps = WithServices<StakingDep & QueryClientDep> &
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
    async ({ sessionKey }, { dispatch, getState, extra, rejectWithValue }) => {
        const stepContext = selectStakingStepContext(getState(), sessionKey);

        if (!stepContext.success) {
            return rejectWithValue(stepContext.rejection);
        }

        const { session, step, account } = stepContext.context;
        const adapter = extra.services.staking.stakingProductRepository.get(session.plan.productId);

        const broadcastingStep = isStakingReviewStep(step)
            ? transitionStakingStep(step, { type: 'broadcasting', attemptId: step.attemptId })
            : null;

        if (broadcastingStep?.status !== 'broadcasting') {
            return rejectWithValue('step-not-ready');
        }

        const attempt = { sessionKey, stepId: step.id, attemptId: broadcastingStep.attemptId };

        if (broadcastingStep.expiresAt !== null && broadcastingStep.expiresAt < Date.now()) {
            dispatch(stakingActions.stepExpired(attempt));

            return rejectWithValue('step-expired');
        }

        dispatch(stakingActions.stepBroadcasting(attempt));

        if (selectStakingStepStatus(getState(), session, step.id) !== 'broadcasting') {
            return rejectWithValue('step-not-ready');
        }

        const flow = getEarnTransactionFlow(adapter.descriptor, session.plan.operation);

        const isMevProtectionEnabled =
            selectIsMevProtectionEnabled(getState()) &&
            selectIsMevProtectionFeatureEnabled(getState());

        // Parsed in production too: a malformed result would otherwise leave the step broadcasting.
        const broadcast = await callStakingAdapter(async () =>
            stakingBroadcastResultSchema.parse(
                await adapter.broadcastStep({
                    ...getStakingStepParams({
                        state: getState(),
                        context: stepContext.context,
                        queryClient: extra.services.queryClient,
                    }),
                    signedStep: broadcastingStep.signed,
                    isMevProtectionEnabled,
                }),
            ),
        );

        if (!broadcast.success) {
            warnStakingAdapterFailure(`step ${step.id} broadcast`, broadcast);

            dispatch(stakingActions.stepBroadcastFailed({ ...attempt, code: broadcast.code }));

            dispatch(
                transactionsActions.transactionBroadcastStatus({ account, flow, status: 'error' }),
            );

            dispatch(
                notificationsActions.addToast({
                    type: 'broadcast-tx-error',
                    error: broadcast.code ?? 'unknown',
                }),
            );

            dispatch(fetchAndUpdateAccountThunk({ accountKey: account.key }));

            return rejectWithValue('adapter-failed');
        }

        const { txid, pendingTransaction } = broadcast.payload;

        dispatch(stakingActions.stepBroadcast({ ...attempt, txid }));

        // The placeholder shows the operation until the backend reports the transaction;
        // the transactions reducer deduplicates by txid and drops it at its deadline.
        if (pendingTransaction !== null) {
            dispatch(
                transactionsActions.addTransaction({
                    account,
                    transactions: [
                        toPendingAccountTransaction({
                            pendingTransaction,
                            txid,
                            blockHeight: selectBlockchainHeightBySymbol(getState(), account.symbol),
                            blockTime:
                                selectRawNetworkFeeInfo(getState(), account.symbol)?.blockTime ?? 0,
                            now: Date.now(),
                        }),
                    ],
                }),
            );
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
