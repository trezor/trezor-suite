import {
    type PlanOperationParams,
    STAKING_OPERATION_ERROR_CODES,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingPlan,
    type StakingProductDescriptor,
    type StakingStep,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    LIDO_MAX_CLAIM_REQUESTS_PER_TRANSACTION,
    type LidoDeployment,
} from '@trezor/network-ethereum-suite-common';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';
import { z } from '@trezor/zod';

import { isPositiveStakingAmount, sumStakingAmounts } from '../../../utils/stakingAmounts';
import { checkStakeAmount, createStakingPlanner, toStakingStep } from '../../../utils/stakingPlan';

const positiveAmount = stakingAmountSchema.refine(isPositiveStakingAmount);
const wstETHAmounts = z.array(positiveAmount).min(1);
const unstakeOptions = z.strictObject({ allowance: stakingAmountSchema, wstETHAmounts });

const claimBatch = {
    requestIds: z.array(positiveAmount).min(1).max(LIDO_MAX_CLAIM_REQUESTS_PER_TRANSACTION),
    hints: z.array(positiveAmount),
};
const withdrawalOptions = z.strictObject({ ...claimBatch, claimableAmount: positiveAmount });

const lidoStepPayload = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('stake'), amount: positiveAmount }),
    z.strictObject({ kind: z.literal('approve'), amount: positiveAmount }),
    z.strictObject({ kind: z.literal('unstake'), amount: positiveAmount, wstETHAmounts }),
    z.strictObject({ kind: z.literal('withdraw'), amount: positiveAmount, ...claimBatch }),
]);

export type LidoStepPayload = z.infer<typeof lidoStepPayload>;

export const parseLidoStepPayload = (step: StakingStep) => lidoStepPayload.parse(step.payload);

const toLidoStep = (payload: LidoStepPayload) =>
    toStakingStep(payload, { awaitConfirmation: true });

type PlanLidoOperationParams = PlanOperationParams & {
    descriptor: StakingProductDescriptor;
    deployment: LidoDeployment;
};

export const planLidoOperation = ({
    descriptor,
    deployment,
    operation,
    amount,
    options,
    position,
}: PlanLidoOperationParams): Promise<StakingPlan> => {
    const { plan, refuse } = createStakingPlanner({
        productId: descriptor.id,
        operation,
        amount,
        options,
    });

    switch (operation) {
        case 'stake': {
            const check = checkStakeAmount({
                amount,
                minStakeAmount: descriptor.limits.minStakeAmount,
            });

            if (check.kind === 'refused') return refuse(check.code);

            if (new BigNumber(check.amount).gt(descriptor.limits.maxStakeAmount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.operationUnavailable);
            }

            return plan(
                [toLidoStep({ kind: 'stake', amount: check.amount })],
                [{ address: deployment.wstETH, providerId: descriptor.providerId }],
            );
        }
        case 'unstake': {
            if (amount === null || !isPositiveStakingAmount(amount)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.amountRequired);
            }

            // The position's staked balance is its ETH valuation. The queue spends wstETH.
            if (
                position?.details?.kind !== 'liquid-token' ||
                new BigNumber(amount).gt(position.details.balance)
            ) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unstakeAboveStaked);
            }

            const parsed = unstakeOptions.safeParse(options);

            if (!parsed.success || sumStakingAmounts(parsed.data.wstETHAmounts) !== amount) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.unstakeSplitInvalid);
            }

            const approval = new BigNumber(parsed.data.allowance).lt(amount)
                ? [toLidoStep({ kind: 'approve', amount })]
                : [];

            return plan(
                [
                    ...approval,
                    toLidoStep({
                        kind: 'unstake',
                        amount,
                        wstETHAmounts: parsed.data.wstETHAmounts,
                    }),
                ],
                [],
            );
        }
        case 'withdraw': {
            const parsed = withdrawalOptions.safeParse(options);

            if (!parsed.success) return refuse(STAKING_PRODUCT_ERROR_CODES.calldataInvalid);

            const { requestIds, hints, claimableAmount } = parsed.data;

            if (
                requestIds.length !== hints.length ||
                requestIds.some((id, index) => {
                    const previous = requestIds[index - 1];

                    return previous !== undefined && BigInt(id) <= BigInt(previous);
                })
            ) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.calldataInvalid);
            }

            // A single clear-signing batch can cover only part of the finalized requests.
            if (new BigNumber(claimableAmount).gt(position?.balances.withdrawable ?? 0)) {
                return refuse(STAKING_PRODUCT_ERROR_CODES.withdrawAmountChanged);
            }

            return plan(
                [toLidoStep({ kind: 'withdraw', amount: claimableAmount, requestIds, hints })],
                [],
            );
        }
        case 'claim':
        case 'vote':
        case 'redelegate':
            return refuse(STAKING_OPERATION_ERROR_CODES.notSupported);
        default:
            return exhaustive(operation);
    }
};
