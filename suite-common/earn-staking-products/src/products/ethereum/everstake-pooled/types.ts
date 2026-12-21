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

// Every step carries its amount: the withdrawal the claimable amount of the position at plan
// time, since compose receives no position.
export const ethereumEverstakePooledStepPayloadSchema = z.strictObject({
    kind: z.enum(['stake', 'unstake', 'withdraw']),
    amount: stakingAmountSchema,
});

export type EthereumEverstakePooledStepPayload = z.infer<
    typeof ethereumEverstakePooledStepPayloadSchema
>;

export const parseEthereumEverstakePooledStepPayload = (
    step: StakingStep,
): EthereumEverstakePooledStepPayload =>
    ethereumEverstakePooledStepPayloadSchema.parse(step.payload);
