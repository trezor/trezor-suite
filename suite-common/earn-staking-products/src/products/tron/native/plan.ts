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

import { TRON_RESOURCE_OPTION_KEY, TRON_VOTES_OPTION_KEY } from './constants';
import {
    type TronVoteAllocation,
    getTronResourceChoice,
    hasUnknownTronOptions,
    parseTronVoteAllocation,
    toTronVoteAllocationRecord,
} from './options';
import { type TronResource, type TronStepPayload, type TronSuperRepresentative } from './types';
import {
    getTronClaimableReward,
    getTronUnstakableAmount,
    getTronVotingPower,
    getTronWithdrawableAmount,
    isTronUnstakeLimitReached,
} from './utils';
import { externalProvider } from '../../../providers/external';
import { isPositiveStakingAmount } from '../../../utils/stakingAmounts';

const toStep = (payload: TronStepPayload, awaitConfirmation = false): StakingStep => ({
    id: payload.kind,
    kind: payload.kind,
    awaitConfirmation,
    review: 'app-and-device',
    payload,
});

export const getTronVoteTargets = (
    allocation: readonly TronVoteAllocation[],
    superRepresentatives: readonly TronSuperRepresentative[],
): StakingPlanTarget[] =>
    allocation.map(({ address }) => ({
        address,
        providerId:
            superRepresentatives.find(candidate => candidate.address === address)?.provider.id ??
            externalProvider.id,
    }));

type ResourceAmountCheck =
    | { kind: 'ok'; amount: StakingAmount; resource: TronResource }
    | { kind: 'refused'; code: string };

const checkResourceAmount = (
    amount: StakingAmount | null,
    options: PlanOperationParams['options'],
): ResourceAmountCheck => {
    if (hasUnknownTronOptions(options, [TRON_RESOURCE_OPTION_KEY])) {
        return { kind: 'refused', code: STAKING_PRODUCT_ERROR_CODES.unknownOption };
    }

    if (amount === null || !isPositiveStakingAmount(amount)) {
        return { kind: 'refused', code: STAKING_PRODUCT_ERROR_CODES.amountRequired };
    }

    const resourceChoice = getTronResourceChoice(options);

    switch (resourceChoice.kind) {
        case 'absent':
            return { kind: 'refused', code: STAKING_PRODUCT_ERROR_CODES.resourceRequired };
        case 'invalid':
            return { kind: 'refused', code: STAKING_PRODUCT_ERROR_CODES.invalidResource };
        case 'resource':
            return { kind: 'ok', amount, resource: resourceChoice.resource };
        default:
            return exhaustive(resourceChoice);
    }
};

export type PlanTronNativeOperationParams = PlanOperationParams & {
    descriptor: StakingProductDescriptor;
    superRepresentatives: readonly TronSuperRepresentative[];
};

export const planTronNativeOperation = ({
    descriptor,
    superRepresentatives,
    account,
    position,
    operation,
    amount,
    options,
}: PlanTronNativeOperationParams): Promise<StakingPlan> => {
    const plan = (
        steps: StakingStep[],
        targets: StakingPlanTarget[],
        plannedAmount: StakingAmount | null = amount,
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

    switch (operation) {
        case 'stake': {
            const check = checkResourceAmount(amount, options);

            if (check.kind === 'refused') {
                return refuse(check.code);
            }

            if (new BigNumber(check.amount).lt(descriptor.limits.minStakeAmount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountBelowMinimum);
            }

            // The vote takes its allocation when it is composed, once the freeze confirmed
            // and the voting power is known; the plan names no target until then.
            return plan(
                [
                    toStep(
                        { kind: 'freeze', amount: check.amount, resource: check.resource },
                        true,
                    ),
                    toStep({ kind: 'vote', votes: null }),
                ],
                [],
            );
        }
        case 'vote': {
            if (hasUnknownTronOptions(options, [TRON_VOTES_OPTION_KEY])) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unknownOption);
            }

            if (amount !== null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountFixed);
            }

            if (account.symbol !== 'trx') {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork);
            }

            const votingPower = getTronVotingPower(position);

            if (votingPower === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
            }

            let allocation: TronVoteAllocation[];

            try {
                allocation = parseTronVoteAllocation({
                    value: options[TRON_VOTES_OPTION_KEY],
                    votingPower,
                });
            } catch (error) {
                return Promise.reject(error);
            }

            return plan(
                [toStep({ kind: 'vote', votes: toTronVoteAllocationRecord(allocation) })],
                getTronVoteTargets(allocation, superRepresentatives),
            );
        }
        case 'unstake': {
            const check = checkResourceAmount(amount, options);

            if (check.kind === 'refused') {
                return refuse(check.code);
            }

            const frozen = getTronUnstakableAmount(position, check.resource);

            if (frozen === null || new BigNumber(check.amount).gt(frozen)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
            }

            if (isTronUnstakeLimitReached(position)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unstakeLimitReached);
            }

            return plan(
                [toStep({ kind: 'unstake', amount: check.amount, resource: check.resource })],
                [],
            );
        }
        case 'withdraw': {
            const withdrawable = getTronWithdrawableAmount(position);

            if (withdrawable === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.nothingToWithdraw);
            }

            if (amount !== null && amount !== withdrawable) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountFixed);
            }

            return plan([toStep({ kind: 'withdraw' })], [], withdrawable);
        }
        case 'claim': {
            const rewards = getTronClaimableReward(position);

            if (rewards === null) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.nothingToClaim);
            }

            if (amount !== null && amount !== rewards) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountFixed);
            }

            return plan([toStep({ kind: 'claim' })], [], rewards);
        }
        case 'redelegate':
            return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
