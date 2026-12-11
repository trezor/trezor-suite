import { z } from '@trezor/zod';

import { timestampSchema } from './primitiveSchemas';
import { stakingAmountSchema } from './stakingAmount';
import { stakingProviderIdSchema } from './stakingProvider';

export const SOLANA_STAKE_ACCOUNT_STATUSES = [
    'inactive',
    'activating',
    'active',
    'deactivating',
    'deactivated',
] as const;

export const solanaStakeAccountStatusSchema = z.enum(SOLANA_STAKE_ACCOUNT_STATUSES);

export type SolanaStakeAccountStatus = z.infer<typeof solanaStakeAccountStatusSchema>;

export const solanaStakeAccountSchema = z.strictObject({
    status: solanaStakeAccountStatusSchema,
    stake: stakingAmountSchema,
    rentExemptReserve: stakingAmountSchema,
    activationEpoch: z.number().int().nonnegative().nullable(),
});

export type SolanaStakeAccount = z.infer<typeof solanaStakeAccountSchema>;

// Bech32 is case-insensitive; the contract keeps the lowercase form the provider identities use.
export const cardanoPoolIdSchema = z.string().regex(/^pool1[02-9ac-hj-np-z]+$/);

/**
 * The DRep as the backend reports it: `id` may be a legacy CIP-105 or a CIP-129 bech32 id, or one
 * of the predefined `drep_always_*` options. Compare it only after normalizing with `hasScript`.
 * Like the pool id, it is display data and never a certificate input; a write kit takes the DRep
 * from the user's choice or omits the certificate.
 */
export const cardanoDrepSchema = z.strictObject({
    id: z.string().min(1),
    hasScript: z.boolean(),
});

export type CardanoDrep = z.infer<typeof cardanoDrepSchema>;

/**
 * The DRep a stake key delegates its vote to, by what it stands for: a predefined choice, a
 * provider's DRep, or a custom one. The product classifies it from `drep`, so a screen compares no
 * ids; `drepId` is the canonical CIP-129 id, or the predefined id, as a write kit addresses it.
 */
export const cardanoVoteDelegationSchema = z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('abstain'), drepId: z.string().min(1) }),
    z.strictObject({ kind: z.literal('no-confidence'), drepId: z.string().min(1) }),
    z.strictObject({
        kind: z.literal('provider'),
        providerId: stakingProviderIdSchema,
        drepId: z.string().min(1),
    }),
    z.strictObject({ kind: z.literal('custom'), drepId: z.string().min(1) }),
]);

export type CardanoVoteDelegation = z.infer<typeof cardanoVoteDelegationSchema>;

export const tronResourceAmountsSchema = z.strictObject({
    energy: stakingAmountSchema,
    bandwidth: stakingAmountSchema,
});

export type TronResourceAmounts = z.infer<typeof tronResourceAmountsSchema>;

/**
 * A stake or an unstake the pool filled at once, from the opposite queue, within its own
 * transaction: the amount is what the pool paid out, and the rest waits out the queue.
 */
export const everstakeInstantFillSchema = z.strictObject({
    txid: z.string().min(1),
    operation: z.enum(['stake', 'unstake']),
    amount: stakingAmountSchema,
});

export type EverstakeInstantFill = z.infer<typeof everstakeInstantFillSchema>;

export const stakingPositionDetailsSchema = z.discriminatedUnion('kind', [
    z.strictObject({
        kind: z.literal('everstake-pooled'),
        /** Every fill the account's transactions show, the confirmed ones included. */
        instantFills: z.array(everstakeInstantFillSchema).readonly(),
    }),
    z.strictObject({
        kind: z.literal('solana-stake-accounts'),
        epoch: z.number().int().nonnegative().nullable(),
        stakeAccounts: z.array(solanaStakeAccountSchema).readonly(),
    }),
    z.strictObject({
        kind: z.literal('cardano-delegation'),
        poolId: cardanoPoolIdSchema.nullable(),
        drep: cardanoDrepSchema.nullable(),
        voteDelegation: cardanoVoteDelegationSchema.nullable(),
    }),
    z.strictObject({
        kind: z.literal('tron-staking'),
        frozen: tronResourceAmountsSchema,
        delegated: tronResourceAmountsSchema,
        votingPower: stakingAmountSchema,
        unallocatedVotingPower: stakingAmountSchema,
        rewardClaimAvailableAt: timestampSchema.nullable(),
    }),
    z.strictObject({
        kind: z.literal('liquid-token'),
        contract: z.string().min(1),
        /** The token balance in its smallest unit; `balances.staked` is its worth in the staked asset. */
        balance: stakingAmountSchema,
    }),
]);

export type StakingPositionDetails = z.infer<typeof stakingPositionDetailsSchema>;
