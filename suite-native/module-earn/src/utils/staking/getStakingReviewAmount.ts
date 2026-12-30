import {
    type ComposedStakingStep,
    type StakingAmount,
    type StakingPlan,
} from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

type GetStakingReviewAmountParams = {
    plan: StakingPlan;
    composedStep: ComposedStakingStep;
};

/* export const getStakingReviewAmount = ({
    plan,
    composedStep,
}: GetStakingReviewAmountParams): StakingAmount | string =>
    plan.operation === 'withdraw' || plan.amount === null
        ? BigNumber.sum(0, ...composedStep.outputs.map(({ amount }) => amount)).toFixed()
        : plan.amount; */

export const getStakingReviewAmount = ({
    plan,
    composedStep,
}: GetStakingReviewAmountParams): StakingAmount | string => {
    if (plan.operation === 'withdraw' || plan.amount === null) {
        const outputAmounts = composedStep.outputs.map(({ amount }) => amount);

        return BigNumber.sum(0, ...outputAmounts).toFixed();
    }

    return plan.amount;
};
