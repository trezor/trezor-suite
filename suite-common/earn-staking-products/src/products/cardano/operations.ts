import type {
    StakingProductAdapter,
    StakingProductDescriptor,
} from '@suite-common/earn-staking-common';

import { broadcastCardanoStep } from './broadcast';
import { composeCardanoStep } from './compose';
import { type CardanoDelegationPools, planCardanoOperation } from './plan';
import { signCardanoStep } from './sign';
import type { CardanoKitDeps } from '../../kits/cardano/types';

export type CardanoStakingOperations = Pick<
    StakingProductAdapter,
    'planOperation' | 'composeStep' | 'signStep' | 'broadcastStep'
>;

export type CreateCardanoStakingOperationsParams = {
    descriptor: StakingProductDescriptor;
    delegationPools: CardanoDelegationPools | null;
};

// The Cardano products differ only in the pools a stake delegates to.
export const createCardanoStakingOperations = (
    { descriptor, delegationPools }: CreateCardanoStakingOperationsParams,
    deps: CardanoKitDeps,
): CardanoStakingOperations => ({
    planOperation: params => planCardanoOperation({ ...params, descriptor, delegationPools }),
    composeStep: params => composeCardanoStep(params, deps),
    signStep: params => signCardanoStep(params, deps),
    broadcastStep: params => broadcastCardanoStep(params, deps),
});
