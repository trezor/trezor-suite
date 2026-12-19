import {
    STAKING_PRODUCT_ERROR_CODES,
    type StakingTransaction,
    stakingAmountSchema,
    stakingFeeLimitSchema,
    stakingFeeRateSchema,
} from '@suite-common/earn-staking-common';
import type { GetTrezorBlockchainDep } from '@trezor/blockchain-core';
import type { GetTrezorConnectDep } from '@trezor/connect-common';
import type { NetworkSymbol } from '@trezor/network-module-types';
import type solana from '@trezor/network-solana/runtime';
import type {
    Connection,
    Fee,
    PrepareStakeSolTxErrorCode,
    PrepareStakeSolTxResponse,
    SolanaTxMeta,
} from '@trezor/network-solana/types';
import { getOwnValue } from '@trezor/utils';
import { z } from '@trezor/zod';

export type SolanaKitBlockchainDep = GetTrezorBlockchainDep<
    'estimateFee' | 'getInfo' | 'pushTransaction'
>;

export type SolanaKitConnectDep = GetTrezorConnectDep<'solanaSignTransaction'>;

/** The URL of the backend the app syncs the network's accounts from; none while it is not connected. */
export type GetBlockchainUrl = (symbol: NetworkSymbol) => string | undefined;

export type GetBlockchainUrlDep = {
    getBlockchainUrl: GetBlockchainUrl;
};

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

// A build the chain state refuses is a fee level the form shows, under the message the legacy
// compose showed for it; any other failure is the kit's own error.
const SOLANA_STALE_BUILD_MESSAGE_IDS = {
    INSUFFICIENT_ACTIVE_STAKE: 'TR_STAKE_SOL_STAKED_BALANCE_CHANGED',
    NO_CLAIMABLE_STAKE: 'TR_STAKE_SOL_NOTHING_TO_CLAIM',
    INVALID_FEE: 'TR_STAKE_SOL_FEE_ESTIMATE_INVALID',
} as const satisfies Partial<Record<PrepareStakeSolTxErrorCode, string>>;

const SOLANA_ACCOUNT_STALE_BUILD_CODES: readonly PrepareStakeSolTxErrorCode[] = [
    'INSUFFICIENT_ACTIVE_STAKE',
    'NO_CLAIMABLE_STAKE',
];

export type SolanaBuildFailure = {
    code: string;
    /** The legacy message id of a build the chain state refused, null for any other failure. */
    messageId: string | null;
    isAccountStale: boolean;
};

export const getSolanaBuildFailure = (
    errorCode: PrepareStakeSolTxErrorCode,
): SolanaBuildFailure => {
    const messageId = getOwnValue(SOLANA_STALE_BUILD_MESSAGE_IDS, errorCode);

    if (messageId === undefined) {
        return {
            code: STAKING_PRODUCT_ERROR_CODES.buildFailed,
            messageId: null,
            isAccountStale: false,
        };
    }

    return {
        code: errorCode,
        messageId,
        isAccountStale: SOLANA_ACCOUNT_STALE_BUILD_CODES.includes(errorCode),
    };
};

export const solanaComposedFeeSchema = z.strictObject({
    feePerUnit: stakingFeeRateSchema,
    feeLimit: stakingFeeLimitSchema.optional(),
    feePerTx: z.string().min(1).optional(),
});

export type SolanaComposedFee = z.infer<typeof solanaComposedFeeSchema>;

// Strict over a type the runtime owns: a field the runtime adds fails
// to compile here, instead of failing every compose at parse.
const solanaTxMetaSchema = z.strictObject({
    deviceAmountLamports: stakingAmountSchema,
    feeLamports: stakingAmountSchema,
    rentLamports: stakingAmountSchema,
    feeIncludingRentLamports: stakingAmountSchema,
    hasSplitInstruction: z.boolean(),
    lastValidBlockHeight: z.number().int().nonnegative(),
}) satisfies z.ZodType<SolanaTxMeta>;

export const solanaUnsignedTxSchema = z.strictObject({
    fee: solanaComposedFeeSchema,
    meta: solanaTxMetaSchema,
});

export type SolanaUnsignedTx = z.infer<typeof solanaUnsignedTxSchema>;

export const parseSolanaUnsignedTx = (unsignedTx: unknown): SolanaUnsignedTx =>
    solanaUnsignedTxSchema.parse(unsignedTx);

export const solanaSignedPayloadSchema = z.strictObject({
    lastValidBlockHeight: solanaTxMetaSchema.shape.lastValidBlockHeight,
});

export type SolanaSignedPayload = z.infer<typeof solanaSignedPayloadSchema>;

export const parseSolanaSignedPayload = (signedPayload: unknown): SolanaSignedPayload =>
    solanaSignedPayloadSchema.parse(signedPayload);
