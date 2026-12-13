import { type StakingStep, stakingAmountSchema } from '@suite-common/earn-staking-common';
import { z } from '@trezor/zod';

export const everstakePoolSchema = z.object({
    name: z.string().min(1),
    autocompoundBalance: stakingAmountSchema,
    pendingBalance: stakingAmountSchema,
    pendingDepositedBalance: stakingAmountSchema,
    withdrawTotalAmount: stakingAmountSchema,
    claimableAmount: stakingAmountSchema,
    restakedReward: stakingAmountSchema,
});

export type EverstakePool = z.infer<typeof everstakePoolSchema>;

// The withdrawal carries the claimable amount of the position at plan time, since compose
// receives no position.
export const ethereumEverstakePooledStepPayloadSchema = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('stake'), amount: stakingAmountSchema }),
    z.strictObject({ kind: z.literal('unstake'), amount: stakingAmountSchema }),
    z.strictObject({ kind: z.literal('withdraw'), amount: stakingAmountSchema }),
]);

export type EthereumEverstakePooledStepPayload = z.infer<
    typeof ethereumEverstakePooledStepPayloadSchema
>;

export const parseEthereumEverstakePooledStepPayload = (
    step: StakingStep,
): EthereumEverstakePooledStepPayload =>
    ethereumEverstakePooledStepPayloadSchema.parse(step.payload);

export const ETHEREUM_EVERSTAKE_POOLED_ERROR_CODES = {
    amountRequired: 'amount-required',
    amountBelowMinimum: 'amount-below-minimum',
    nothingToWithdraw: 'nothing-to-withdraw',
    calldataInvalid: 'calldata-invalid',
    calldataMismatch: 'calldata-mismatch',
    poolStateUnavailable: 'pool-state-unavailable',
    unstakeAboveStaked: 'unstake-above-staked',
    withdrawRequestNotFilled: 'withdraw-request-not-filled',
    withdrawAmountChanged: 'withdraw-amount-changed',
} as const;
