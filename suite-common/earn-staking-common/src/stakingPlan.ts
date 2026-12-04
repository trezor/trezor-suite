import {
    Boolean,
    Number,
    String,
    Unknown,
    array,
    createType,
    err,
    nullOr,
    object,
    ok,
    record,
    union,
} from '@evolu/common';

import { NonEmptyString } from './primitiveSchemas';
import { StakingAmount } from './stakingAmount';
import { StakingFeeLevels } from './stakingFeeLevels';
import { StakingOperation, StakingOperationOptions, StakingStepKind } from './stakingOperation';
import { StakingProductId } from './stakingProductId';

export const STAKING_STEP_REVIEWS = ['app-and-device', 'device-only'] as const;

export const StakingStepReview = union(...STAKING_STEP_REVIEWS);

export type StakingStepReview = typeof StakingStepReview.Output;

export const StakingStep = object({
    id: NonEmptyString,
    kind: StakingStepKind,
    awaitConfirmation: Boolean,
    review: StakingStepReview,
    payload: Unknown,
});

export type StakingStep = typeof StakingStep.Output;

export const StakingPlan = object({
    productId: StakingProductId,
    operation: StakingOperation,
    amount: nullOr(StakingAmount),
    options: StakingOperationOptions,
    steps: createType(
        'StakingPlanSteps',
        array(StakingStep),
        steps =>
            steps.length > 0
                ? ok(steps)
                : err({ type: 'StakingPlanSteps' as const, value: steps }),
        () => 'Expected at least one step.',
    ),
});

export type StakingPlan = typeof StakingPlan.Output;

export const StakingStepOutput = object({
    address: NonEmptyString,
    amount: StakingAmount,
});

export type StakingStepOutput = typeof StakingStepOutput.Output;

export const ComposedStakingStep = object({
    feeLevels: StakingFeeLevels,
    outputs: array(StakingStepOutput),
    unsignedTx: Unknown,
    validityMs: nullOr(
        createType(
            'StakingStepValidity',
            Number,
            value =>
                globalThis.Number.isInteger(value) && value > 0
                    ? ok(value)
                    : err({ type: 'StakingStepValidity' as const, value }),
            () => 'The value is not a positive integer.',
        ),
    ),
});

export type ComposedStakingStep = typeof ComposedStakingStep.Output;

export const SignedStakingStep = object({
    serializedTx: NonEmptyString,
});

export type SignedStakingStep = typeof SignedStakingStep.Output;

// The broadcast response may carry more fields than the txid read here.
export const StakingBroadcastResult = object(
    {
        txid: NonEmptyString,
    },
    record(String, Unknown),
);

export type StakingBroadcastResult = typeof StakingBroadcastResult.Output;
