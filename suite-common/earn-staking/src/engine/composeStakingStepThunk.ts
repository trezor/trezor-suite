import {
    type ComposedStakingStep,
    type StakingCustomFee,
    type StakingOperationOptions,
    assertComposedStakingStep,
    stakingCustomFeeSchema,
    stakingOperationOptionsSchema,
} from '@suite-common/earn-staking-common';
import type { QueryClientDep } from '@suite-common/react-query';
import {
    type AccountsRootState,
    type FetchAndUpdateAccountThunkDeps,
    type FetchAndUpdateAccountThunkState,
    type TransactionsRootState,
    type UpdateFeeInfoThunkState,
    fetchAndUpdateAccountThunk,
    selectNetworkFeeStatus,
    selectRawNetworkFeeInfo,
    updateFeeInfoThunk,
} from '@suite-common/wallet-core';
import { getConvertedOrDefaultFeeInfo } from '@suite-common/wallet-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import type { StakingDep } from '../stakingServices';
import { callStakingAdapter, warnStakingAdapterFailure } from './callStakingAdapter';
import { STAKING_ENGINE_ACTION_PREFIX } from './constants';
import { getStakingStepParams } from './getStakingStepParams';
import type { StakingEngineRejection } from './stakingEngineRejection';
import { toStakingFeeInfo } from '../fees/toStakingFeeInfo';
import { type StakingRootState, stakingActions } from '../state/stakingReducer';
import type { StakingSessionKey } from '../state/stakingSessionKey';
import {
    selectIsStakingSessionCurrent,
    selectStakingSessionStep,
    selectStakingStepContext,
} from '../state/stakingSessionSelectors';
import { transitionStakingStep } from '../state/stakingStepTransition';

type ComposeStakingStepParams = {
    sessionKey: StakingSessionKey;
    customFee?: StakingCustomFee;
    stepOptions?: StakingOperationOptions;
    inputsKey?: string;
};

export const hasAccountStaleFeeLevel = ({ feeLevels }: ComposedStakingStep) =>
    Object.values(feeLevels).some(level => level?.type === 'error' && level.isAccountStale);

export type ComposeStakingStepThunkState = StakingRootState &
    AccountsRootState &
    TransactionsRootState &
    UpdateFeeInfoThunkState &
    FetchAndUpdateAccountThunkState;

export type ComposeStakingStepThunkDeps = WithServices<StakingDep & QueryClientDep> &
    FetchAndUpdateAccountThunkDeps;

export const composeStakingStepThunk = createThunk<
    ComposedStakingStep,
    ComposeStakingStepParams,
    {
        state: ComposeStakingStepThunkState;
        extra: ComposeStakingStepThunkDeps;
        rejectValue: StakingEngineRejection;
    }
>(
    `${STAKING_ENGINE_ACTION_PREFIX}/composeStakingStep`,
    async (
        { sessionKey, customFee, stepOptions, inputsKey },
        { dispatch, getState, extra, rejectWithValue, signal, requestId: attemptId },
    ) => {
        const parsedCustomFee =
            customFee === undefined ? null : stakingCustomFeeSchema.safeParse(customFee);

        if (parsedCustomFee !== null && !parsedCustomFee.success) {
            return rejectWithValue('invalid-custom-fee');
        }

        const parsedStepOptions = stakingOperationOptionsSchema.safeParse(stepOptions ?? {});

        if (!parsedStepOptions.success) {
            return rejectWithValue('invalid-step-options');
        }

        const stepContext = selectStakingStepContext(getState(), sessionKey);

        if (!stepContext.success) {
            return rejectWithValue(stepContext.rejection);
        }

        const { session, step, account } = stepContext.context;
        const adapter = extra.services.staking.stakingProductRepository.get(session.plan.productId);

        if (transitionStakingStep(step, { type: 'composing', attemptId }) === null) {
            return rejectWithValue('step-not-ready');
        }

        const attempt = { sessionKey, stepId: step.id, attemptId };

        const isAttemptComposing = () => {
            const current = selectStakingSessionStep(getState(), session, step.id);

            return (
                (current?.status === 'pending' || current?.status === 'composed') &&
                current.composeAttemptId === attemptId
            );
        };

        dispatch(stakingActions.stepComposing(attempt));

        if (!isAttemptComposing()) {
            return rejectWithValue('step-not-ready');
        }

        const abandon = () => {
            dispatch(stakingActions.stepComposeAbandoned(attempt));

            return rejectWithValue('attempt-superseded');
        };

        // A preloaded entry holds the defaults the app starts with, not the network's rates, so
        // the rates are fetched when the network has none of its own yet. A fetch in flight or one
        // that failed is not repeated here: the step is composed on what the reducer holds.
        const feeStatus = selectNetworkFeeStatus(getState(), account.symbol);

        if (feeStatus === null || feeStatus === 'preloaded') {
            await dispatch(updateFeeInfoThunk({ networkSymbol: account.symbol }));
        }

        const rawFeeInfo = selectRawNetworkFeeInfo(getState(), account.symbol);

        const feeInfo = toStakingFeeInfo(
            getConvertedOrDefaultFeeInfo({ networkType: account.networkType, feeInfo: rawFeeInfo }),
        );

        if (signal.aborted) {
            return abandon();
        }

        if (!isAttemptComposing()) {
            return rejectWithValue('attempt-superseded');
        }

        // Read after the fee info arrives. Removing an account removes its sessions too,
        // so the attempt check above has already refused a compose whose account is gone.
        const stepParams = getStakingStepParams({
            state: getState(),
            context: stepContext.context,
            queryClient: extra.services.queryClient,
        });

        if (stepParams === null) {
            return rejectWithValue('account-not-found');
        }

        const composed = await callStakingAdapter(() =>
            adapter.composeStep({
                ...stepParams,
                customFee: parsedCustomFee === null ? null : parsedCustomFee.data,
                feeInfo,
                stepOptions: parsedStepOptions.data,
            }),
        );

        if (!selectIsStakingSessionCurrent(getState(), session)) {
            return rejectWithValue('session-replaced');
        }

        if (signal.aborted) {
            return abandon();
        }

        if (!isAttemptComposing()) {
            return rejectWithValue('attempt-superseded');
        }

        const refreshStaleAccount = () =>
            dispatch(
                fetchAndUpdateAccountThunk({ accountKey: account.key, forceFullRefresh: true }),
            );

        if (!composed.success) {
            warnStakingAdapterFailure(`step ${step.id} compose`, composed);

            if (composed.isAccountStale) {
                void refreshStaleAccount();
            }

            dispatch(
                stakingActions.stepComposeFailed({
                    ...attempt,
                    error: composed.isAccountStale
                        ? { kind: 'compose-failed', code: composed.code, isAccountStale: true }
                        : { kind: 'compose-failed', code: composed.code },
                }),
            );

            return rejectWithValue('adapter-failed');
        }

        assertComposedStakingStep(composed.payload);

        if (hasAccountStaleFeeLevel(composed.payload)) {
            void refreshStaleAccount();
        }

        dispatch(
            stakingActions.stepComposed({
                ...attempt,
                composed: composed.payload,
                stepOptions: parsedStepOptions.data,
                inputsKey,
            }),
        );

        return composed.payload;
    },
);
