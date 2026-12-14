import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingPlan,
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
    getCardanoStakeAmount,
    getCardanoStakedAmount,
    getCardanoVoteDelegation,
    getParsedCardanoStakingInfo,
    isCardanoStakeKeyRegistered,
    isCardanoWithdrawalBlocked,
    selectCardanoDelegationPool,
} from './utils';
import { ZERO_STAKING_AMOUNT, isPositiveStakingAmount } from '../../utils/stakingAmounts';
import { checkFixedAmount, createStakingPlanner, toStakingStep } from '../../utils/stakingPlan';

// Every Cardano step is reviewed on the device alone.
const toStep = (payload: CardanoStepPayload): StakingStep =>
    toStakingStep(payload, { review: 'device-only' });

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
    const { plan, refuse } = createStakingPlanner({
        productId: descriptor.id,
        operation,
        amount,
        options,
    });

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

            const stakeAmount = getCardanoStakeAmount(account);

            if (stakeAmount === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.accountNotReady);
            }

            const check = checkFixedAmount({ amount, fixedAmount: stakeAmount });

            if (check.kind === 'refused') {
                return refuse(check.code);
            }

            if (drepChoice.kind === 'absent') {
                return refuse(STAKING_PRODUCT_ERROR_CODES.drepOptionRequired);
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
                check.amount,
            );
        }
        case 'vote': {
            // A vote moves nothing.
            const check = checkFixedAmount({ amount, fixedAmount: ZERO_STAKING_AMOUNT });

            if (check.kind === 'refused') {
                return refuse(check.code);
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
                    return refuse(STAKING_PRODUCT_ERROR_CODES.drepOptionRequired);
                case 'invalid':
                    return refuse(STAKING_PRODUCT_ERROR_CODES.invalidDrep);
                case 'current':
                    return refuse(STAKING_PRODUCT_ERROR_CODES.voteUnchanged);
                case 'drep':
                    return areCardanoDrepIdsEqual(liveDrepId, drepChoice.drepId)
                        ? refuse(STAKING_PRODUCT_ERROR_CODES.voteUnchanged)
                        : plan(
                              [toStep({ kind: 'vote', drepId: drepChoice.drepId })],
                              [],
                              check.amount,
                          );
                default:
                    return exhaustive(drepChoice);
            }
        }
        case 'unstake': {
            if (stakingInfo === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.stakeKeyNotRegistered);
            }

            // The deregistration frees the whole stake.
            const check = checkFixedAmount({
                amount,
                fixedAmount: getCardanoStakedAmount(stakingInfo),
            });

            if (check.kind === 'refused') {
                return refuse(check.code);
            }

            if (isWithdrawalBlocked) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.missingDrep);
            }

            return plan([toStep({ kind: 'deregister' })], [], check.amount);
        }
        case 'claim': {
            if (stakingInfo === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.stakeKeyNotRegistered);
            }

            const { rewards, stakeAddress } = stakingInfo;

            if (!isPositiveStakingAmount(rewards) || stakeAddress === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.nothingToClaim);
            }

            const check = checkFixedAmount({ amount, fixedAmount: rewards });

            if (check.kind === 'refused') {
                return refuse(check.code);
            }

            if (isWithdrawalBlocked) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.missingDrep);
            }

            return plan([toStep({ kind: 'claim' })], [], check.amount);
        }
        case 'withdraw':
        case 'redelegate':
            return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
