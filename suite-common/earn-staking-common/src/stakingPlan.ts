import type { AccountTransaction } from '@trezor/connect-common';
import { z } from '@trezor/zod';

import { stakingAmountSchema } from './stakingAmount';
import { stakingFeeLevelsSchema } from './stakingFeeLevels';
import {
    stakingOperationOptionsSchema,
    stakingOperationSchema,
    stakingStepKindSchema,
} from './stakingOperation';
import { stakingTransactionFlowSchema } from './stakingProductDescriptor';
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
    transactionFlow: stakingTransactionFlowSchema.optional(),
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
    steps: z
        .array(stakingStepSchema)
        .min(1)
        .readonly()
        .refine(steps => new Set(steps.map(step => step.id)).size === steps.length, {
            error: 'Expected the step ids to be unique',
        }),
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
    // The review the composed transaction needs, for a product whose plan can only predict it:
    // the Solana split, foreseen from a cached position. The step takes it when composed.
    review: stakingStepReviewSchema.optional(),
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
    signedPayload: z.unknown().optional(),
});

export type SignedStakingStep = z.infer<typeof signedStakingStepSchema>;

/**
 * The placeholder of a broadcast transaction until the backend reports it, in Connect's
 * transaction shape without the fields the engine stamps: the txid and the block. The deadline
 * is the block height the placeholder is dropped at unless the backend reported the transaction
 * by then. A kit sets it only for an expiry the chain fixes, as the Solana blockhash validity
 * does; every other placeholder gets the engine's estimate.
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
> & {
    deadline?: number;
};

type ConnectTransactionDetails = AccountTransaction['details'];
type ConnectSolanaSpecific = NonNullable<AccountTransaction['solanaSpecific']>;

const STAKING_PENDING_TRANSACTION_TYPES = [
    'sent',
    'recv',
    'self',
    'joint',
    'contract',
    'failed',
    'unknown',
] as const satisfies readonly AccountTransaction['type'][];

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const connectObjectSchema = <TValue>() => z.custom<TValue>(isPlainObject);

// The wallet compares these addresses with the account's descriptor, lower-cased, to tell whether
// the account signed (isSignedByDescriptor): a value that is no string would throw there.
const hasAddressStrings = (value: Record<string, unknown>) =>
    value.addresses === undefined ||
    (Array.isArray(value.addresses) &&
        value.addresses.every(address => typeof address === 'string'));

const connectAddressedObjectSchema = <TValue>() =>
    z.custom<TValue>(value => isPlainObject(value) && hasAddressStrings(value));

const baseUnitsSchema = z.string().regex(/^\d+$/);

export const stakingPendingTransactionSchema = z.object({
    type: z.enum(STAKING_PENDING_TRANSACTION_TYPES),
    amount: baseUnitsSchema,
    fee: baseUnitsSchema,
    targets: z.array(connectAddressedObjectSchema<AccountTransaction['targets'][number]>()),
    tokens: z.array(connectObjectSchema<AccountTransaction['tokens'][number]>()),
    internalTransfers:
        z.array(connectObjectSchema<AccountTransaction['internalTransfers'][number]>()),
    details: z.object({
        vin: z.array(connectAddressedObjectSchema<ConnectTransactionDetails['vin'][number]>()),
        vout: z.array(connectAddressedObjectSchema<ConnectTransactionDetails['vout'][number]>()),
        size: z.number(),
        totalInput: z.string(),
        totalOutput: z.string(),
    }),
    ethereumSpecific:
        connectObjectSchema<NonNullable<AccountTransaction['ethereumSpecific']>>().optional(),
    // A confirmed status would settle an awaiting step on its own placeholder.
    solanaSpecific: z
        .custom<ConnectSolanaSpecific>(value => isPlainObject(value) && value.status === 'pending')
        .optional(),
    cardanoSpecific:
        connectObjectSchema<NonNullable<AccountTransaction['cardanoSpecific']>>().optional(),
    tronSpecific: connectObjectSchema<NonNullable<AccountTransaction['tronSpecific']>>().optional(),
    deadline: z.number().int().positive().optional(),
}) satisfies z.ZodType<StakingPendingTransaction>;

export const stakingBroadcastResultSchema = z.object({
    txid: z.string().min(1),
    pendingTransaction: stakingPendingTransactionSchema.nullable(),
});

export type StakingBroadcastResult = z.infer<typeof stakingBroadcastResultSchema>;
