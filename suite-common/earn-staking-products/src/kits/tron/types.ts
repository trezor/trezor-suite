import type { StakingTransaction } from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import type { TronStakingContract } from '@trezor/network-tron-suite-common';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { z } from '@trezor/zod';

export type TronKitBlockchainDep = GetTrezorBlockchainDep<'getInfo' | 'pushTransaction'>;

export type TronKitConnectDep = GetTrezorConnectDep<
    'tronComposeTransaction' | 'tronSignTransaction'
>;

export type TronKitDeps = TronKitBlockchainDep & TronKitConnectDep;

const tronHexAddressSchema = z.string().regex(/^41[0-9a-f]{40}$/);

const tronSunSchema = z.number().int().positive();

const tronOwnerSchema = z.strictObject({ owner_address: tronHexAddressSchema });

const tronResourceContractValueSchema = tronOwnerSchema.extend({
    balance: tronSunSchema,
    resource: z.enum(PROTO.TronResourceCode),
});

const tronVoteSchema = z.strictObject({
    address: tronHexAddressSchema,
    count: z.number().int().positive(),
});

export const tronStakingContractSchema = z.discriminatedUnion('type', [
    z.strictObject({
        type: z.literal('FreezeBalanceV2Contract'),
        parameter: z.strictObject({ value: tronResourceContractValueSchema }),
    }),
    z.strictObject({
        type: z.literal('UnfreezeBalanceV2Contract'),
        parameter: z.strictObject({ value: tronResourceContractValueSchema }),
    }),
    z.strictObject({
        type: z.literal('VoteWitnessContract'),
        parameter: z.strictObject({
            value: tronOwnerSchema.extend({ votes: z.array(tronVoteSchema).min(1) }),
        }),
    }),
    z.strictObject({
        type: z.literal('WithdrawExpireUnfreezeContract'),
        parameter: z.strictObject({ value: tronOwnerSchema }),
    }),
    z.strictObject({
        type: z.literal('WithdrawBalanceContract'),
        parameter: z.strictObject({ value: tronOwnerSchema }),
    }),
]) satisfies z.ZodType<TronStakingContract>;

export const tronUnsignedTxSchema = z.strictObject({
    contract: tronStakingContractSchema,
    /** The bytes the contract takes on the dummy block, which the bandwidth is priced by. */
    bandwidth: z.number().int().nonnegative(),
});

export type TronUnsignedTx = z.infer<typeof tronUnsignedTxSchema>;

export const parseTronUnsignedTx = (unsignedTx: unknown): TronUnsignedTx =>
    tronUnsignedTxSchema.parse(unsignedTx);

// The txid is derived from the signed raw data, so the broadcast knows it before the push.
export const tronSignedPayloadSchema = z.strictObject({
    txid: z.string().regex(/^[0-9a-f]{64}$/),
});

export type TronSignedPayload = z.infer<typeof tronSignedPayloadSchema>;

export const parseTronSignedPayload = (signedPayload: unknown): TronSignedPayload =>
    tronSignedPayloadSchema.parse(signedPayload);

export type TronStakingTransactionSpecific = NonNullable<StakingTransaction['tronSpecific']>;
