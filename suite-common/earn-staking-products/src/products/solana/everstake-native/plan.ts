import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    type SolanaStakeAccount,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingStepReview,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';

import {
    checkStakeAmount,
    checkUnstakeAmount,
    checkWithdrawableAmount,
    createStakingPlanner,
    toStakingStep,
} from '../../../utils/stakingPlan';
import { getSolanaUnstakeSplit } from '../utils';

const getStakeAccounts = (position: StakingPosition | null): readonly SolanaStakeAccount[] =>
    position?.details?.kind === 'solana-stake-accounts' ? position.details.stakeAccounts : [];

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

    const { plan, refuse } = createStakingPlanner({ productId: descriptor.id, operation, amount });

    switch (operation) {
        case 'stake': {
            // A stake account delegates at least the protocol minimum, which the limits state.
            const check = checkStakeAmount({
                amount,
                minStakeAmount: descriptor.limits.minStakeAmount,
            });

            if (check.kind === 'refused') return refuse(check.code);

            return plan(
                [toStakingStep({ kind: 'stake', amount: check.amount })],
                [voteAccountTarget],
            );
        }
        case 'unstake': {
            // The runtime refuses it too, but only once composed, as a stale stake level.
            const check = checkUnstakeAmount({ amount, position });

            if (check.kind === 'refused') return refuse(check.code);

            const split = getSolanaUnstakeSplit({
                stakeAccounts: getStakeAccounts(position),
                amount: check.amount,
            });

            if (split === 'invalid') {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unstakeSplitInvalid);
            }

            const review: StakingStepReview = split === 'valid' ? 'device-only' : 'app-and-device';

            return plan(
                [toStakingStep({ kind: 'unstake', amount: check.amount }, { review })],
                [voteAccountTarget],
            );
        }
        case 'withdraw': {
            if (!position?.operations.includes('withdraw')) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw);
            }

            const check = checkWithdrawableAmount(position);

            if (check.kind === 'refused') return refuse(check.code);

            return plan([toStakingStep({ kind: 'withdraw', amount: check.amount })], []);
        }
        case 'claim':
        case 'vote':
        case 'redelegate':
            return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
