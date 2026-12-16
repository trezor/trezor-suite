import {
    STAKING_PRODUCT_ERROR_CODES,
    type StakingTransaction,
    stakingAmountSchema,
    stakingFeeLimitSchema,
    stakingFeeRateSchema,
} from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import type solana from '@trezor/network-solana/runtime';
import type {
    Connection,
    Fee,
    PrepareStakeSolTxErrorCode,
    PrepareStakeSolTxResponse,
    SolanaSourceStakeAccount,
    SolanaTxMeta,
} from '@trezor/network-solana/types';
import { getOwnValue } from '@trezor/utils';
import { z } from '@trezor/zod';

import type { GetBlockchainUrlDep } from '../../deps';

export type SolanaKitBlockchainDep = GetTrezorBlockchainDep<
    'estimateFee' | 'getInfo' | 'pushTransaction'
>;

export type SolanaKitConnectDep = GetTrezorConnectDep<'solanaSignTransaction'>;

export type SolanaKitBackendDeps = SolanaKitBlockchainDep & GetBlockchainUrlDep;

export type SolanaKitDeps = SolanaKitBackendDeps & SolanaKitConnectDep;

/** The Solana runtime, loaded on first use so its RPC client stays out of the main bundle. */
export type SolanaRuntime = Awaited<ReturnType<typeof solana>>;

export type SolanaStakingBuildParams = {
    runtime: SolanaRuntime;
    connection: Connection;
    /** The compute budget to build with; the runtime's default without one. */
    estimatedFee?: Fee;
};

/**
 * Builds the staking transaction of a step on the chain state the connection reads: the product
 * picks the runtime builder, the validator and the SDK source, the kit the budget and the
 * blockhash. Called for the draft the fee is estimated on, for the composed transaction and again
 * at signing, since a blockhash goes stale.
 */
export type SolanaStakingBuild = (
    params: SolanaStakingBuildParams,
) => Promise<PrepareStakeSolTxResponse>;

export type SolanaBuiltTransaction = Extract<PrepareStakeSolTxResponse, { success: true }>;

export type SolanaStakeOperation = NonNullable<
    NonNullable<StakingTransaction['solanaSpecific']>['stakeOperation']
>['type'];

export type SolanaBuildFailure = {
    code: string;
    /** The legacy message id of a build the chain state refused, null for any other failure. */
    messageId: string | null;
    isAccountStale: boolean;
};

// A build the chain state refuses under a legacy message is a fee level the form shows, stale when
// the stake accounts moved under the plan. A split the accounts no longer admit has no message:
// the plan refused it on the position, so the account is stale and the form plans again. Any other
// failure is the kit's own error.
const SOLANA_REFUSED_BUILDS = {
    INSUFFICIENT_ACTIVE_STAKE: {
        code: 'INSUFFICIENT_ACTIVE_STAKE',
        messageId: 'TR_STAKE_SOL_STAKED_BALANCE_CHANGED',
        isAccountStale: true,
    },
    NO_CLAIMABLE_STAKE: {
        code: 'NO_CLAIMABLE_STAKE',
        messageId: 'TR_STAKE_SOL_NOTHING_TO_CLAIM',
        isAccountStale: true,
    },
    INVALID_FEE: {
        code: 'INVALID_FEE',
        messageId: 'TR_STAKE_SOL_FEE_ESTIMATE_INVALID',
        isAccountStale: false,
    },
    INVALID_SPLIT: {
        code: STAKING_PRODUCT_ERROR_CODES.unstakeSplitInvalid,
        messageId: null,
        isAccountStale: true,
    },
} as const satisfies Partial<Record<PrepareStakeSolTxErrorCode, SolanaBuildFailure>>;

export const getSolanaBuildFailure = (errorCode: PrepareStakeSolTxErrorCode): SolanaBuildFailure =>
    getOwnValue(SOLANA_REFUSED_BUILDS, errorCode) ?? {
        code: STAKING_PRODUCT_ERROR_CODES.buildFailed,
        messageId: null,
        isAccountStale: false,
    };

export const solanaComposedFeeSchema = z.strictObject({
    feePerUnit: stakingFeeRateSchema,
    feeLimit: stakingFeeLimitSchema.optional(),
    feePerTx: z.string().min(1).optional(),
});

export type SolanaComposedFee = z.infer<typeof solanaComposedFeeSchema>;

const solanaSourceStakeAccountSchema = z.strictObject({
    address: z.string().min(1),
    lamports: stakingAmountSchema,
});

// Strict over a type the runtime owns: a field the runtime adds fails
// to compile here, instead of failing every compose at parse.
const solanaTxMetaSchema = z.strictObject({
    deviceAmountLamports: stakingAmountSchema,
    feeLamports: stakingAmountSchema,
    rentLamports: stakingAmountSchema,
    feeIncludingRentLamports: stakingAmountSchema,
    hasSplitInstruction: z.boolean(),
    lastValidBlockHeight: z.number().int().nonnegative(),
    sourceStakeAccounts: z.array(solanaSourceStakeAccountSchema).readonly(),
}) satisfies z.ZodType<SolanaTxMeta>;

const byAddress = (a: SolanaSourceStakeAccount, b: SolanaSourceStakeAccount): number =>
    a.address.localeCompare(b.address);

export const isSameSolanaSourceStakeAccounts = (
    composed: readonly SolanaSourceStakeAccount[],
    built: readonly SolanaSourceStakeAccount[],
): boolean => {
    if (composed.length !== built.length) return false;

    const sortedBuilt = built.toSorted(byAddress);

    return composed
        .toSorted(byAddress)
        .every(
            (account, index) =>
                account.address === sortedBuilt[index]?.address &&
                account.lamports === sortedBuilt[index]?.lamports,
        );
};

export const solanaUnsignedTxSchema = z.strictObject({
    fee: solanaComposedFeeSchema,
    meta: solanaTxMetaSchema,
});

export type SolanaUnsignedTx = z.infer<typeof solanaUnsignedTxSchema>;

export const parseSolanaUnsignedTx = (unsignedTx: unknown): SolanaUnsignedTx =>
    solanaUnsignedTxSchema.parse(unsignedTx);

// What broadcast needs of the signed transaction and the bytes do not say outright: when its
// blockhash expires, and its signature, so a push the node took but did not confirm is named.
export const solanaSignedPayloadSchema = z.strictObject({
    lastValidBlockHeight: solanaTxMetaSchema.shape.lastValidBlockHeight,
    signature: z.string().min(1),
});

export type SolanaSignedPayload = z.infer<typeof solanaSignedPayloadSchema>;

export const parseSolanaSignedPayload = (signedPayload: unknown): SolanaSignedPayload =>
    solanaSignedPayloadSchema.parse(signedPayload);
