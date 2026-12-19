import { type StakingTransaction, stakingAmountSchema } from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { z } from '@trezor/zod';

export type CardanoKitBlockchainDep = GetTrezorBlockchainDep<'getInfo' | 'pushTransaction'>;

export type CardanoKitConnectDep = GetTrezorConnectDep<
    'cardanoComposeTransaction' | 'cardanoSignTransaction'
>;

export type CardanoKitDeps = CardanoKitBlockchainDep & CardanoKitConnectDep;

const cardanoCertificateSchema = z.strictObject({
    type: z.enum(PROTO.CardanoCertificateType),
    path: z.string().min(1),
    pool: z.string().min(1).optional(),
    dRep: z
        .strictObject({
            type: z.enum(PROTO.CardanoDRepType),
            keyHash: z.string().optional(),
            scriptHash: z.string().optional(),
        })
        .optional(),
});

export const cardanoWithdrawalSchema = z.strictObject({
    amount: stakingAmountSchema,
    path: z.string().min(1),
    stakeAddress: z.string().min(1),
});

export type CardanoWithdrawal = z.infer<typeof cardanoWithdrawalSchema>;

// The certificates and withdrawals a step asks the transaction to carry.
export const cardanoStakingRequestSchema = z.strictObject({
    certificates: z.array(cardanoCertificateSchema).readonly(),
    withdrawals: z.array(cardanoWithdrawalSchema).readonly(),
});

export type CardanoStakingRequest = z.infer<typeof cardanoStakingRequestSchema>;

const cardanoPlanOutputSchema = z.looseObject({
    amount: stakingAmountSchema,
    address: z.string().min(1).optional(),
    addressParameters: z.looseObject({ path: z.string().min(1) }).optional(),
});

export type CardanoPlanOutput = z.infer<typeof cardanoPlanOutputSchema>;

export const cardanoComposedPlanSchema = z.strictObject({
    fee: stakingAmountSchema,
    totalSpent: stakingAmountSchema,
    inputs: z
        .array(
            z.strictObject({
                path: z.string().min(1),
                prev_hash: z.string().min(1),
                prev_index: z.number().int().nonnegative(),
            }),
        )
        .readonly(),
    outputs: z.array(cardanoPlanOutputSchema).readonly(),
});

export type CardanoComposedPlan = z.infer<typeof cardanoComposedPlanSchema>;

export const cardanoUnsignedTxSchema = z.strictObject({
    request: cardanoStakingRequestSchema,
    // The sign plans again on the UTXOs of its moment, so only the priced totals are kept.
    plan: cardanoComposedPlanSchema.pick({ fee: true, totalSpent: true }),
});

export type CardanoUnsignedTx = z.infer<typeof cardanoUnsignedTxSchema>;

export const parseCardanoUnsignedTx = (unsignedTx: unknown): CardanoUnsignedTx =>
    cardanoUnsignedTxSchema.parse(unsignedTx);

export type CardanoStakingSubtype = NonNullable<
    NonNullable<StakingTransaction['cardanoSpecific']>['subtype']
>;

const cardanoVinVoutSchema = z.strictObject({
    n: z.number().int().nonnegative(),
    addresses: z.array(z.string().min(1)).readonly(),
    isAddress: z.literal(true),
    value: stakingAmountSchema,
    isAccountOwned: z.literal(true).optional(),
});

export type CardanoVinVout = z.infer<typeof cardanoVinVoutSchema>;

export const cardanoSignedPayloadSchema = z.strictObject({
    txid: z.string().min(1),
    fee: stakingAmountSchema,
    deposit: stakingAmountSchema.nullable(),
    withdrawal: stakingAmountSchema.nullable(),
    vin: z.array(cardanoVinVoutSchema).readonly(),
    vout: z.array(cardanoVinVoutSchema).readonly(),
});

export type CardanoSignedPayload = z.infer<typeof cardanoSignedPayloadSchema>;
