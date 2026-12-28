import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingPlan,
    type StakingPlanTarget,
    type StakingProductDescriptor,
    TRON_RESOURCE_OPTION_KEY,
    TRON_VOTES_OPTION_KEY,
    type TronResource,
    type TronVoteAllocation,
    toTronVoteAllocationRecord,
} from '@suite-common/earn-staking-common';
import { exhaustive } from '@trezor/type-utils';

import {
    getTronResourceChoice,
    getTronVoteTotal,
    hasUnknownTronOptions,
    parseTronVoteAllocation,
} from './options';
import { type TronStepPayload, type TronSuperRepresentative } from './types';
import { checkTronStep, getTronRepresentativeProvider } from './utils';
import {
    type ToStakingStepOptions,
    checkFixedAmount,
    checkStakeAmount,
    checkUnstakeAmount,
    createStakingPlanner,
    toStakingStep,
} from '../../../utils/stakingPlan';

const getTronVoteTargets = (
    allocation: readonly TronVoteAllocation[],
    superRepresentatives: readonly TronSuperRepresentative[],
): StakingPlanTarget[] =>
    allocation.map(({ address }) => ({
        address,
        providerId: getTronRepresentativeProvider(superRepresentatives, address).id,
    }));

// Every Tron flow shows its transaction as pending until the chain confirms it, the vote that
// follows a freeze included.
const toTronStep = (payload: TronStepPayload, options: ToStakingStepOptions = {}) =>
    toStakingStep(payload, { ...options, awaitConfirmation: true });

type ResourceCheck =
    { kind: 'accepted'; resource: TronResource } | { kind: 'refused'; code: string };

// The resource a freeze or an unfreeze names, the one option these operations take.
const checkResourceOption = (options: PlanOperationParams['options']): ResourceCheck => {
    if (hasUnknownTronOptions(options, [TRON_RESOURCE_OPTION_KEY])) {
        return { kind: 'refused', code: STAKING_PRODUCT_ERROR_CODES.unknownOption };
    }

    const resourceChoice = getTronResourceChoice(options);

    switch (resourceChoice.kind) {
        case 'absent':
            return { kind: 'refused', code: STAKING_PRODUCT_ERROR_CODES.resourceRequired };
        case 'invalid':
            return { kind: 'refused', code: STAKING_PRODUCT_ERROR_CODES.invalidResource };
        case 'resource':
            return { kind: 'accepted', resource: resourceChoice.resource };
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
    const { plan, refuse } = createStakingPlanner({
        productId: descriptor.id,
        operation,
        amount,
        options,
    });

    switch (operation) {
        case 'stake': {
            const resource = checkResourceOption(options);

            if (resource.kind === 'refused') return refuse(resource.code);

            const check = checkStakeAmount({
                amount,
                minStakeAmount: descriptor.limits.minStakeAmount,
            });

            if (check.kind === 'refused') return refuse(check.code);

            const payload: TronStepPayload = {
                kind: 'freeze',
                amount: check.amount,
                resource: resource.resource,
            };
            const checked = checkTronStep({
                payload,
                account,
                position,
                limits: descriptor.limits,
            });

            if (checked.kind === 'refused') return refuse(checked.code);

            // The vote takes its allocation when it is composed, once the freeze confirmed
            // and the voting power is known; the plan names no target until then.
            return plan(
                [
                    toTronStep(payload, { transactionFlow: 'freeze' }),
                    toTronStep({ kind: 'vote', votes: null }),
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

            let allocation: TronVoteAllocation[];

            try {
                allocation = parseTronVoteAllocation(options[TRON_VOTES_OPTION_KEY]);
            } catch (error) {
                return Promise.reject(error);
            }

            const payload: TronStepPayload = {
                kind: 'vote',
                votes: toTronVoteAllocationRecord(allocation),
            };
            const checked = checkTronStep({
                payload,
                account,
                position,
                limits: descriptor.limits,
                votes: getTronVoteTotal(allocation),
            });

            if (checked.kind === 'refused') return refuse(checked.code);

            return plan(
                [toTronStep(payload)],
                getTronVoteTargets(allocation, superRepresentatives),
            );
        }
        case 'unstake': {
            const resource = checkResourceOption(options);

            if (resource.kind === 'refused') return refuse(resource.code);

            const check = checkUnstakeAmount({ amount, position });

            if (check.kind === 'refused') return refuse(check.code);

            const payload: TronStepPayload = {
                kind: 'unstake',
                amount: check.amount,
                resource: resource.resource,
            };
            const checked = checkTronStep({
                payload,
                account,
                position,
                limits: descriptor.limits,
            });

            if (checked.kind === 'refused') return refuse(checked.code);

            return plan([toTronStep(payload)], []);
        }
        case 'withdraw':
        case 'claim': {
            const payload: TronStepPayload = { kind: operation };
            const checked = checkTronStep({
                payload,
                account,
                position,
                limits: descriptor.limits,
            });

            if (checked.kind === 'refused') return refuse(checked.code);

            const check = checkFixedAmount({ amount, fixedAmount: checked.amount });

            if (check.kind === 'refused') return refuse(check.code);

            return plan([toTronStep(payload)], [], check.amount);
        }
        case 'redelegate':
            return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
