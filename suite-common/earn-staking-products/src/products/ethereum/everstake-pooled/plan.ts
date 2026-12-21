import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingProductId,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';

import { type EverstakePoolDeployment } from './deployments';
import { everstakeProvider } from '../../../providers/everstake';
import {
    checkStakeAmount,
    checkUnstakeAmount,
    checkWithdrawableAmount,
    createStakingPlanner,
    toStakingStep,
} from '../../../utils/stakingPlan';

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

    const { plan, refuse } = createStakingPlanner({ productId, operation, amount });

    switch (operation) {
        case 'stake': {
            const check = checkStakeAmount({ amount, minStakeAmount: deployment.minStakeAmount });

            if (check.kind === 'refused') return refuse(check.code);

            return plan([toStakingStep({ kind: 'stake', amount: check.amount })], [poolTarget]);
        }
        case 'unstake': {
            // The sign-time pool check refuses this too, but only after the user confirmed.
            const check = checkUnstakeAmount({ amount, position });

            if (check.kind === 'refused') return refuse(check.code);

            return plan([toStakingStep({ kind: 'unstake', amount: check.amount })], [poolTarget]);
        }
        case 'withdraw': {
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
