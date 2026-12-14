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
    hasPendingStakingOperation,
} from '@suite-common/earn-staking-common';
import {
    CARDANO_ALWAYS_ABSTAIN_DREP_ID,
    areCardanoDrepIdsEqual,
} from '@trezor/network-cardano-suite-common';
import { exhaustive } from '@trezor/type-utils';

import { getCardanoDrepChoice } from './options';
import { type CardanoStepPayload } from './types';
import {
    getCardanoVoteDelegation,
    getParsedCardanoStakingInfo,
    isCardanoStakeKeyRegistered,
    isCardanoWithdrawalBlocked,
    selectCardanoDelegationPool,
} from './utils';
import { isPositiveStakingAmount } from '../../utils/stakingAmounts';

const toStep = (payload: CardanoStepPayload): StakingStep => ({
    id: payload.kind,
    kind: payload.kind,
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
    position,
    operation,
    amount,
    options,
    productInfo,
}: PlanCardanoOperationParams): Promise<StakingPlan> => {
    const plan = (
        steps: StakingStep[],
        targets: StakingPlanTarget[],
        plannedAmount: StakingAmount | null = null,
    ): Promise<StakingPlan> =>
        Promise.resolve({
            productId: descriptor.id,
            operation,
            amount: plannedAmount,
            options,
            steps,
            targets,
        });

    const refuse = (code: string): Promise<StakingPlan> =>
        Promise.reject(new StakingAdapterError(code));

    const drepChoice = getCardanoDrepChoice(options);

    if (drepChoice.kind === 'unknown-option') {
        return refuse(STAKING_PRODUCT_ERROR_CODES.unknownOption);
    }

    const stakingInfo = getParsedCardanoStakingInfo({ account });

    if (isCardanoStakeKeyRegistered(account) && stakingInfo === null) {
        return refuse(STAKING_PRODUCT_ERROR_CODES.accountNotReady);
    }

    const hasLiveVote = stakingInfo !== null && stakingInfo.drep !== null;
    const isWithdrawalBlocked = stakingInfo !== null && isCardanoWithdrawalBlocked(stakingInfo);

    switch (operation) {
        case 'stake': {
            if (delegationPools === null) {
                return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
            }

            if (amount !== null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountFixed);
            }

            if (drepChoice.kind === 'absent') {
                return refuse(STAKING_PRODUCT_ERROR_CODES.drepRequired);
            }

            if (drepChoice.kind === 'invalid') {
                return refuse(STAKING_PRODUCT_ERROR_CODES.invalidDrep);
            }

            const poolId = selectCardanoDelegationPool({
                currentPoolId: stakingInfo?.poolId ?? null,
                targets: productInfo?.targets ?? [],
                ...delegationPools,
            });

            const getDelegationDrepId = (): string | null => {
                if (drepChoice.kind === 'drep') {
                    return drepChoice.drepId;
                }

                return hasLiveVote ? null : CARDANO_ALWAYS_ABSTAIN_DREP_ID;
            };

            return plan(
                [
                    toStep({
                        kind: 'delegate',
                        register: !isCardanoStakeKeyRegistered(account),
                        poolId,
                        drepId: getDelegationDrepId(),
                    }),
                ],
                [{ address: poolId, providerId: descriptor.providerId }],
            );
        }
        case 'vote': {
            if (amount !== null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountFixed);
            }

            if (stakingInfo === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.stakeKeyNotRegistered);
            }

            if (position !== null && hasPendingStakingOperation(position)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
            }

            const liveDrepId = getCardanoVoteDelegation(stakingInfo.drep)?.drepId ?? null;

            switch (drepChoice.kind) {
                case 'absent':
                    return refuse(STAKING_PRODUCT_ERROR_CODES.drepRequired);
                case 'invalid':
                    return refuse(STAKING_PRODUCT_ERROR_CODES.invalidDrep);
                case 'current':
                    return refuse(STAKING_PRODUCT_ERROR_CODES.voteUnchanged);
                case 'drep':
                    return areCardanoDrepIdsEqual(liveDrepId, drepChoice.drepId)
                        ? refuse(STAKING_PRODUCT_ERROR_CODES.voteUnchanged)
                        : plan([toStep({ kind: 'vote', drepId: drepChoice.drepId })], []);
                default:
                    return exhaustive(drepChoice);
            }
        }
        case 'unstake': {
            if (amount !== null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountFixed);
            }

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

            const { rewards, stakeAddress } = stakingInfo;

            if (!isPositiveStakingAmount(rewards) || stakeAddress === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.nothingToClaim);
            }

            if (amount !== null && amount !== rewards) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountFixed);
            }

            if (isWithdrawalBlocked) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.missingDrep);
            }

            return plan([toStep({ kind: 'claim' })], [], rewards);
        }
        case 'withdraw':
        case 'redelegate':
            return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
