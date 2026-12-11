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
    type GetOrFetchRawFeeInfoThunkState,
    type TransactionsRootState,
    getOrFetchRawFeeInfoThunk,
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
    options?: StakingOperationOptions;
};

export type ComposeStakingStepThunkState = StakingRootState &
    AccountsRootState &
    TransactionsRootState &
    GetOrFetchRawFeeInfoThunkState;

export type ComposeStakingStepThunkDeps = WithServices<StakingDep & QueryClientDep>;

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
        { sessionKey, customFee, options },
        { dispatch, getState, extra, rejectWithValue, requestId: attemptId },
    ) => {
        const parsedCustomFee =
            customFee === undefined ? null : stakingCustomFeeSchema.safeParse(customFee);

        if (parsedCustomFee !== null && !parsedCustomFee.success) {
            return rejectWithValue('invalid-custom-fee');
        }

        const parsedOptions = stakingOperationOptionsSchema.safeParse(options ?? {});

        if (!parsedOptions.success) {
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

        const rawFeeInfo = await dispatch(
            getOrFetchRawFeeInfoThunk({ networkSymbol: account.symbol }),
        ).unwrap();

        const feeInfo = toStakingFeeInfo(
            getConvertedOrDefaultFeeInfo({ networkType: account.networkType, feeInfo: rawFeeInfo }),
        );

        if (!isAttemptComposing()) {
            return rejectWithValue('attempt-superseded');
        }

        const composed = await callStakingAdapter(() =>
            adapter.composeStep({
                ...getStakingStepParams({
                    state: getState(),
                    context: stepContext.context,
                    queryClient: extra.services.queryClient,
                }),
                customFee: parsedCustomFee === null ? null : parsedCustomFee.data,
                feeInfo,
                options: parsedOptions.data,
            }),
        );

        if (!selectIsStakingSessionCurrent(getState(), session)) {
            return rejectWithValue('session-replaced');
        }

        if (!isAttemptComposing()) {
            return rejectWithValue('attempt-superseded');
        }

        if (!composed.success) {
            warnStakingAdapterFailure(`step ${step.id} compose`, composed);

            dispatch(
                stakingActions.stepComposeFailed({
                    ...attempt,
                    error: { kind: 'compose-failed', code: composed.code },
                }),
            );

            return rejectWithValue('adapter-failed');
        }

        assertComposedStakingStep(composed.payload);

        dispatch(
            stakingActions.stepComposed({
                ...attempt,
                composed: composed.payload,
                options: parsedOptions.data,
            }),
        );

        return composed.payload;
    },
);
