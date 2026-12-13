import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingProductDescriptor,
    type StakingStep,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { SOLANA_PRODUCT_ERROR_CODES, type SolanaStepPayload } from './types';
import { isPositiveStakingAmount } from '../../utils/stakingAmounts';

const toStep = (payload: SolanaStepPayload): StakingStep => ({
    id: payload.kind,
    kind: payload.kind,
    awaitConfirmation: false,
    review: 'app-and-device',
    payload,
});

const hasPositiveAmount = (amount: StakingAmount | null): amount is StakingAmount =>
    amount !== null && isPositiveStakingAmount(amount);

export type PlanSolanaOperationParams = PlanOperationParams & {
    descriptor: StakingProductDescriptor;
    /** The vote account the product delegates to. */
    validator: string;
};

export const planSolanaOperation = ({
    descriptor,
    validator,
    operation,
    amount,
    position,
}: PlanSolanaOperationParams): Promise<StakingPlan> => {
    const validatorTarget: StakingPlanTarget = {
        address: validator,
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
                return refuse(SOLANA_PRODUCT_ERROR_CODES.amountRequired);
            }

            // A stake account delegates at least the protocol minimum, which the limits state.
            if (new BigNumber(amount).lt(descriptor.limits.minStakeAmount)) {
                return refuse(SOLANA_PRODUCT_ERROR_CODES.amountBelowMinimum);
            }

            return plan([toStep({ kind: 'stake', amount })], [validatorTarget]);
        }
        case 'unstake': {
            if (!hasPositiveAmount(amount)) {
                return refuse(SOLANA_PRODUCT_ERROR_CODES.amountRequired);
            }

            return plan([toStep({ kind: 'unstake', amount })], [validatorTarget]);
        }
        case 'withdraw': {
            const withdrawable = position?.balances.withdrawable ?? null;

            if (!position?.operations.includes('withdraw') || !hasPositiveAmount(withdrawable)) {
                return refuse(SOLANA_PRODUCT_ERROR_CODES.nothingToWithdraw);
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
