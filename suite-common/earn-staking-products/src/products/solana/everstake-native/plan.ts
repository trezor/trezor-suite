import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    type SolanaStakeAccount,
    StakingAdapterError,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingPosition,
    type StakingProductDescriptor,
    type StakingStep,
    type StakingStepReview,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { isPositiveStakingAmount } from '../../../utils/stakingAmounts';
import { type SolanaStepPayload } from '../types';
import { getSolanaUnstakeSplit } from '../utils';

const toStep = (
    payload: SolanaStepPayload,
    review: StakingStepReview = 'app-and-device',
): StakingStep => ({
    id: payload.kind,
    kind: payload.kind,
    awaitConfirmation: false,
    review,
    payload,
});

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
            if (amount === null || !isPositiveStakingAmount(amount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountRequired);
            }

            // A stake account delegates at least the protocol minimum, which the limits state.
            if (new BigNumber(amount).lt(descriptor.limits.minStakeAmount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountBelowMinimum);
            }

            return plan([toStep({ kind: 'stake', amount })], [voteAccountTarget]);
        }
        case 'unstake': {
            if (amount === null || !isPositiveStakingAmount(amount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountRequired);
            }

            // The runtime refuses it too, but only once composed, as a stale stake level.
            if (new BigNumber(amount).gt(position?.balances.staked ?? 0)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
            }

            const split = getSolanaUnstakeSplit({
                stakeAccounts: getStakeAccounts(position),
                amount,
            });

            if (split === 'invalid') {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unstakeSplitInvalid);
            }

            const review: StakingStepReview = split === 'valid' ? 'device-only' : 'app-and-device';

            return plan([toStep({ kind: 'unstake', amount }, review)], [voteAccountTarget]);
        }
        case 'withdraw': {
            const withdrawable = position?.balances.withdrawable ?? null;

            if (
                !position?.operations.includes('withdraw') ||
                withdrawable === null ||
                !isPositiveStakingAmount(withdrawable)
            ) {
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
