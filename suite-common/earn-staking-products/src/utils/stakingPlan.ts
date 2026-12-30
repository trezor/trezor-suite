import {
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingPosition,
    type StakingProductErrorCode,
    type StakingStep,
    type StakingStepKind,
} from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

import { isPositiveStakingAmount } from './stakingAmounts';

export type StakingStepPayload = { kind: StakingStepKind };

export type ToStakingStepOptions = Partial<
    Pick<StakingStep, 'review' | 'awaitConfirmation' | 'transactionFlow'>
>;

// One transaction per step, named after its payload; the review, the wait for confirmation and
// a broadcast flow other than the plan's are the product's call.
export const toStakingStep = <TPayload extends StakingStepPayload>(
    payload: TPayload,
    {
        review = 'app-and-device',
        awaitConfirmation = false,
        transactionFlow,
    }: ToStakingStepOptions = {},
): StakingStep => ({
    id: payload.kind,
    kind: payload.kind,
    awaitConfirmation,
    review,
    ...(transactionFlow === undefined ? {} : { transactionFlow }),
    payload,
});

export type StakingPlannerParams = Pick<StakingPlan, 'productId' | 'operation' | 'amount'> &
    Partial<Pick<StakingPlan, 'options'>>;

export type StakingPlanner = {
    /** The plan's amount is the one asked for unless the product fixes it, as a withdrawal does. */
    plan: (
        steps: readonly StakingStep[],
        targets: readonly StakingPlanTarget[],
        plannedAmount?: StakingAmount | null,
    ) => Promise<StakingPlan>;
    refuse: (code: string) => Promise<StakingPlan>;
};

// The plan and the refusal of one operation, as planOperation returns them.
export const createStakingPlanner = ({
    productId,
    operation,
    amount,
    options = {},
}: StakingPlannerParams): StakingPlanner => ({
    plan: (steps, targets, plannedAmount = amount) =>
        Promise.resolve({ productId, operation, amount: plannedAmount, options, steps, targets }),
    refuse: code => Promise.reject(new StakingAdapterError(code)),
});

export type StakingAmountCheck =
    | { kind: 'accepted'; amount: StakingAmount }
    | { kind: 'refused'; code: StakingProductErrorCode };

const accepted = (amount: StakingAmount): StakingAmountCheck => ({ kind: 'accepted', amount });

const refused = (code: StakingProductErrorCode): StakingAmountCheck => ({ kind: 'refused', code });

export type CheckStakeAmountParams = {
    amount: StakingAmount | null;
    minStakeAmount: StakingAmount;
};

export const checkStakeAmount = ({ amount, minStakeAmount }: CheckStakeAmountParams) => {
    if (amount === null || !isPositiveStakingAmount(amount)) {
        return refused(STAKING_PRODUCT_ERROR_CODES.amountRequired);
    }

    if (new BigNumber(amount).lt(minStakeAmount)) {
        return refused(STAKING_PRODUCT_ERROR_CODES.amountBelowMinimum);
    }

    return accepted(amount);
};

export type CheckUnstakeAmountParams = {
    amount: StakingAmount | null;
    position: StakingPosition | null;
};

// The chain refuses an unstake above the stake too, but only once composed or at signing.
export const checkUnstakeAmount = ({ amount, position }: CheckUnstakeAmountParams) => {
    if (amount === null || !isPositiveStakingAmount(amount)) {
        return refused(STAKING_PRODUCT_ERROR_CODES.amountRequired);
    }

    if (new BigNumber(amount).gt(position?.balances.staked ?? 0)) {
        return refused(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
    }

    return accepted(amount);
};

export type CheckFixedAmountParams = {
    amount: StakingAmount | null;
    fixedAmount: StakingAmount;
};

export const checkFixedAmount = ({ amount, fixedAmount }: CheckFixedAmountParams) =>
    amount === null || new BigNumber(amount).eq(fixedAmount)
        ? accepted(fixedAmount)
        : refused(STAKING_PRODUCT_ERROR_CODES.amountFixed);

// A withdrawal takes what the position says is withdrawable, nothing less.
export const checkWithdrawableAmount = (position: StakingPosition | null) => {
    const withdrawable = position?.balances.withdrawable ?? null;

    if (withdrawable === null || !isPositiveStakingAmount(withdrawable)) {
        return refused(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw);
    }

    return accepted(withdrawable);
};
