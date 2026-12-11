import type { AccountTransaction } from '@trezor/connect-common';
import { z } from '@trezor/zod';

import { stakingAmountSchema } from './stakingAmount';
import { stakingFeeLevelsSchema } from './stakingFeeLevels';
import {
    stakingOperationOptionsSchema,
    stakingOperationSchema,
    stakingStepKindSchema,
} from './stakingOperation';
import { stakingProductIdSchema } from './stakingProductId';
import { stakingProviderIdSchema } from './stakingProvider';

export const STAKING_STEP_REVIEWS = ['app-and-device', 'device-only'] as const;

export const stakingStepReviewSchema = z.enum(STAKING_STEP_REVIEWS);

export type StakingStepReview = z.infer<typeof stakingStepReviewSchema>;

export const stakingStepSchema = z.strictObject({
    id: z.string().min(1),
    kind: stakingStepKindSchema,
    awaitConfirmation: z.boolean(),
    review: stakingStepReviewSchema,
    payload: z.unknown(),
});

export type StakingStep = z.infer<typeof stakingStepSchema>;

// What the plan delegates to: the Cardano pool, the Solana validator, the voted Tron
// representatives. Empty when the operation names no target, as a withdrawal does.
export const stakingPlanTargetSchema = z.strictObject({
    address: z.string().min(1),
    providerId: stakingProviderIdSchema,
});

export type StakingPlanTarget = z.infer<typeof stakingPlanTargetSchema>;

export const stakingPlanSchema = z.strictObject({
    productId: stakingProductIdSchema,
    operation: stakingOperationSchema,
    amount: stakingAmountSchema.nullable(),
    options: stakingOperationOptionsSchema,
    steps: z.array(stakingStepSchema).min(1).readonly(),
    targets: z.array(stakingPlanTargetSchema).readonly(),
});

export type StakingPlan = z.infer<typeof stakingPlanSchema>;

export const stakingStepOutputSchema = z.strictObject({
    address: z.string().min(1),
    amount: stakingAmountSchema,
});

export type StakingStepOutput = z.infer<typeof stakingStepOutputSchema>;

export const composedStakingStepSchema = z.strictObject({
    feeLevels: stakingFeeLevelsSchema,
    outputs: z.array(stakingStepOutputSchema).readonly(),
    unsignedTx: z.unknown(),
    validityMs: z.number().int().positive().nullable(),
});

export type ComposedStakingStep = z.infer<typeof composedStakingStepSchema>;

// What the review shows and the chain does not report:
// the EVM nonce the transaction was signed with,
// the Tron txid derived from the signed raw data and compared with the pushed one.
export const signedStakingStepDetailsSchema = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('ethereum'), nonce: z.string().regex(/^\d+$/) }),
    z.strictObject({ kind: z.literal('tron'), txid: z.string().min(1) }),
]);

export type SignedStakingStepDetails = z.infer<typeof signedStakingStepDetailsSchema>;

export const signedStakingStepSchema = z.strictObject({
    serializedTx: z.string().min(1),
    details: signedStakingStepDetailsSchema.nullable(),
});

export type SignedStakingStep = z.infer<typeof signedStakingStepSchema>;

/**
 * The placeholder of a broadcast transaction until the backend reports it, in Connect's
 * transaction shape without the fields the engine stamps: the txid, the block and the deadline.
 */
export type StakingPendingTransaction = Pick<
    AccountTransaction,
    | 'type'
    | 'amount'
    | 'fee'
    | 'targets'
    | 'tokens'
    | 'internalTransfers'
    | 'details'
    | 'ethereumSpecific'
    | 'solanaSpecific'
    | 'cardanoSpecific'
    | 'tronSpecific'
>;

const isStakingPendingTransaction = (value: unknown): value is StakingPendingTransaction =>
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof value.type === 'string' &&
    'amount' in value &&
    typeof value.amount === 'string' &&
    'fee' in value &&
    typeof value.fee === 'string' &&
    'targets' in value &&
    Array.isArray(value.targets) &&
    'tokens' in value &&
    Array.isArray(value.tokens) &&
    'internalTransfers' in value &&
    Array.isArray(value.internalTransfers) &&
    'details' in value &&
    typeof value.details === 'object' &&
    value.details !== null;

// Connect's transaction is a TypeBox type, so the schema checks the shape the transactions
// reducer reads and keeps the rest as it came.
export const stakingPendingTransactionSchema = z.custom<StakingPendingTransaction>(
    isStakingPendingTransaction,
    'Expected a pending transaction in the account transaction shape',
);

export const stakingBroadcastResultSchema = z.object({
    txid: z.string().min(1),
    pendingTransaction: stakingPendingTransactionSchema.nullable(),
});

export type StakingBroadcastResult = z.infer<typeof stakingBroadcastResultSchema>;
