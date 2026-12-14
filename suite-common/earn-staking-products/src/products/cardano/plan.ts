import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    StakingAdapterError,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingProductDescriptor,
    type StakingStep,
} from '@suite-common/earn-staking-common';
import { CARDANO_ALWAYS_ABSTAIN_DREP_ID } from '@trezor/network-cardano-suite-common';
import { exhaustive } from '@trezor/type-utils';

import { type CardanoStepPayload } from './types';
import {
    getParsedCardanoStakingInfo,
    isCardanoStakeKeyRegistered,
    isCardanoWithdrawalBlocked,
    selectCardanoDelegationPool,
} from './utils';
import { isPositiveStakingAmount } from '../../utils/stakingAmounts';

const toStep = (payload: CardanoStepPayload): StakingStep => ({
    id: payload.kind,
    kind: payload.kind === 'claim' ? 'claim' : payload.kind,
    awaitConfirmation: false,
    review: 'device-only',
    payload,
});

export type CardanoDelegationPools = {
    poolIds: readonly string[];
    defaultPoolId: string;
};

export type PlanCardanoOperationParams = PlanOperationParams & {
    descriptor: StakingProductDescriptor;
    delegationPools: CardanoDelegationPools | null;
};

export const planCardanoOperation = ({
    descriptor,
    delegationPools,
    account,
    operation,
    amount,
    productInfo,
}: PlanCardanoOperationParams): Promise<StakingPlan> => {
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

    const stakingInfo = getParsedCardanoStakingInfo({ account });

    const isWithdrawalBlocked = stakingInfo !== null && isCardanoWithdrawalBlocked(stakingInfo);

    switch (operation) {
        case 'stake': {
            if (delegationPools === null) {
                return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
            }

            const poolId = selectCardanoDelegationPool({
                currentPoolId: stakingInfo?.poolId ?? null,
                targets: productInfo?.targets ?? [],
                ...delegationPools,
            });

            return plan(
                [
                    toStep({
                        kind: 'delegate',
                        register: !isCardanoStakeKeyRegistered(account),
                        poolId,
                        drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID,
                    }),
                ],
                [{ address: poolId, providerId: descriptor.providerId }],
            );
        }
        case 'unstake': {
            if (stakingInfo === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.stakeKeyNotRegistered);
            }

            if (isWithdrawalBlocked) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.missingDrep);
            }

            return plan([toStep({ kind: 'deregister' })], []);
        }
        case 'claim': {
            if (stakingInfo === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.stakeKeyNotRegistered);
            }

            if (
                !isPositiveStakingAmount(stakingInfo.rewards) ||
                stakingInfo.stakeAddress === null
            ) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.nothingToClaim);
            }

            if (isWithdrawalBlocked) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.missingDrep);
            }

            return plan([toStep({ kind: 'claim' })], []);
        }
        case 'vote':
        case 'withdraw':
        case 'redelegate':
            return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
