import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingOperationErrorCode,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingProductErrorCode,
    type StakingProductId,
    type StakingStep,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { type EverstakePoolDeployment } from './deployments';
import { type EthereumEverstakePooledStepPayload } from './types';
import { everstakeProvider } from '../../../providers/everstake';
import { isPositiveStakingAmount } from '../../../utils/stakingAmounts';

const toStep = (payload: EthereumEverstakePooledStepPayload): StakingStep => ({
    id: payload.kind,
    kind: payload.kind,
    awaitConfirmation: false,
    review: 'app-and-device',
    payload,
});

export type PlanEthereumEverstakePooledOperationParams = PlanOperationParams & {
    productId: StakingProductId;
    deployment: EverstakePoolDeployment;
};

export const planEthereumEverstakePooledOperation = ({
    productId,
    deployment,
    operation,
    amount,
    position,
}: PlanEthereumEverstakePooledOperationParams): Promise<StakingPlan> => {
    const poolTarget: StakingPlanTarget = {
        address: deployment.poolAddress,
        providerId: everstakeProvider.id,
    };

    const plan = (steps: StakingStep[], targets: StakingPlanTarget[]): Promise<StakingPlan> =>
        Promise.resolve({ productId, operation, amount, options: {}, steps, targets });

    const refuse = (
        code: StakingProductErrorCode | StakingOperationErrorCode,
    ): Promise<StakingPlan> => Promise.reject(new StakingAdapterError(code));

    switch (operation) {
        case 'stake': {
            if (amount === null || !isPositiveStakingAmount(amount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountRequired);
            }

            if (new BigNumber(amount).lt(deployment.minStakeAmount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountBelowMinimum);
            }

            return plan([toStep({ kind: 'stake', amount })], [poolTarget]);
        }
        case 'unstake': {
            if (amount === null || !isPositiveStakingAmount(amount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountRequired);
            }

            // The sign-time pool check refuses this too, but only after the user confirmed.
            if (new BigNumber(amount).gt(position?.balances.staked ?? 0)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
            }

            return plan([toStep({ kind: 'unstake', amount })], [poolTarget]);
        }
        case 'withdraw': {
            const withdrawable = position?.balances.withdrawable ?? null;

            if (withdrawable === null || !isPositiveStakingAmount(withdrawable)) {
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
