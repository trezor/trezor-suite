import {
    type SolanaStakeAccount,
    type StakingStep,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import { z } from '@trezor/zod';

export type ParsedSolanaStakeAccount = SolanaStakeAccount & {
    voteAccount: string | null;
    isClaimable?: boolean;
};

export const solanaStepPayloadSchema = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('stake'), amount: stakingAmountSchema }),
    z.strictObject({ kind: z.literal('unstake'), amount: stakingAmountSchema }),
    z.strictObject({ kind: z.literal('withdraw'), amount: stakingAmountSchema }),
]);

export type SolanaStepPayload = z.infer<typeof solanaStepPayloadSchema>;

export const parseSolanaStepPayload = (step: StakingStep): SolanaStepPayload =>
    solanaStepPayloadSchema.parse(step.payload);

export const SOLANA_PRODUCT_ERROR_CODES = {
    amountRequired: 'amount-required',
    amountBelowMinimum: 'amount-below-minimum',
    nothingToWithdraw: 'nothing-to-withdraw',
} as const;
