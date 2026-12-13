import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingProductDescriptor,
    type StakingStep,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { isPositiveStakingAmount } from '../../../utils/stakingAmounts';
import { type SolanaStepPayload } from '../types';

const toStep = (payload: SolanaStepPayload): StakingStep => ({
    id: payload.kind,
    kind: payload.kind,
    awaitConfirmation: false,
    review: 'app-and-device',
    payload,
});

const hasPositiveAmount = (amount: StakingAmount | null): amount is StakingAmount =>
    amount !== null && isPositiveStakingAmount(amount);

export type PlanSolanaEverstakeNativeOperationParams = PlanOperationParams & {
    descriptor: StakingProductDescriptor;
    /** The vote account the product delegates to. */
    voteAccount: string;
};

export const planSolanaEverstakeNativeOperation = ({
    descriptor,
    voteAccount,
    operation,
    amount,
    position,
}: PlanSolanaEverstakeNativeOperationParams): Promise<StakingPlan> => {
    const voteAccountTarget: StakingPlanTarget = {
        address: voteAccount,
        providerId: descriptor.providerId,
    };

    const plan = (steps: StakingStep[], targets: StakingPlanTarget[]): Promise<StakingPlan> =>
        Promise.resolve({
            productId: descriptor.id,
            operation,
            amount,
            options: {},
            steps,
            targets,
        });

    const refuse = (code: string): Promise<StakingPlan> =>
        Promise.reject(new StakingAdapterError(code));

    switch (operation) {
        case 'stake': {
            if (!hasPositiveAmount(amount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountRequired);
            }

            // A stake account delegates at least the protocol minimum, which the limits state.
            if (new BigNumber(amount).lt(descriptor.limits.minStakeAmount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountBelowMinimum);
            }

            return plan([toStep({ kind: 'stake', amount })], [voteAccountTarget]);
        }
        case 'unstake': {
            if (!hasPositiveAmount(amount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountRequired);
            }

            return plan([toStep({ kind: 'unstake', amount })], [voteAccountTarget]);
        }
        case 'withdraw': {
            const withdrawable = position?.balances.withdrawable ?? null;

            if (!position?.operations.includes('withdraw') || !hasPositiveAmount(withdrawable)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw);
            }

            return plan([toStep({ kind: 'withdraw', amount: withdrawable })], []);
        }
        case 'claim':
        case 'vote':
        case 'redelegate':
            return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
