import { BigNumber, typedObjectKeys } from '@trezor/utils';
import { z } from '@trezor/zod';

import { firmwareVersionSchema, networkSymbolSchema } from './primitiveSchemas';
import { stakingAmountSchema } from './stakingAmount';
import { stakingNetworkTypeSchema } from './stakingNetworkType';
import { stakingOperationSchema } from './stakingOperation';
import { stakingProductPlatformsSchema } from './stakingPlatform';
import { stakingProductAssetSchema } from './stakingProductAsset';
import { stakingProductIdSchema, stakingProductTypeSchema } from './stakingProductId';
import { stakingProviderIdSchema } from './stakingProvider';

export const stakingProductLimitsSchema = z
    .strictObject({
        minStakeAmount: stakingAmountSchema,
        maxStakeAmount: stakingAmountSchema,
        minWithdrawalAmount: stakingAmountSchema,
        feeBufferBalance: stakingAmountSchema,
        minBalanceForStaking: stakingAmountSchema,
        minStakeAmountForDashboard: stakingAmountSchema,
        registrationDeposit: stakingAmountSchema,
    })
    // The staking detail explains the minimum balance as these two parts, so they must add up.
    .refine(
        ({ minStakeAmount, minWithdrawalAmount, minBalanceForStaking }) =>
            new BigNumber(minStakeAmount).plus(minWithdrawalAmount).eq(minBalanceForStaking),
        {
            error: 'Expected the minimum balance for staking to be the minimum stake plus the withdrawal reserve',
            path: ['minBalanceForStaking'],
        },
    );

export type StakingProductLimits = z.infer<typeof stakingProductLimitsSchema>;

export const STAKING_OPTION_KINDS = ['boolean', 'choice', 'allocation'] as const;

export const stakingOptionFieldSchema = z.strictObject({
    key: z.string().min(1),
    kind: z.enum(STAKING_OPTION_KINDS),
});

export type StakingOptionField = z.infer<typeof stakingOptionFieldSchema>;

export const stakingConsentKeySchema = z.templateLiteral(['staking:', z.string()]);

export type StakingConsentKey = z.infer<typeof stakingConsentKeySchema>;

export const STAKING_PRODUCT_EXCLUSIVITIES = ['none', 'account'] as const;

export const STAKING_RATE_KINDS = ['apy', 'apr'] as const;

export type StakingRateKind = (typeof STAKING_RATE_KINDS)[number];

/**
 * `compounded`: rewards are part of `balances.staked`, restaked into it or delegated with it as
 * Cardano's reward balance is; `getStakingPositionPrincipal` takes them out. `claimable`: rewards
 * accrue apart from the stake and are paid out by `claim`. `expected`: rewards are an estimate,
 * since the chain pays them into the stake without reporting them. Whether rewards can be claimed
 * is the `claim` operation, not the kind.
 */
export const STAKING_REWARDS_KINDS = ['compounded', 'claimable', 'expected'] as const;

export const stakingRewardsKindSchema = z.enum(STAKING_REWARDS_KINDS);

export type StakingRewardsKind = z.infer<typeof stakingRewardsKindSchema>;

/**
 * The flow a broadcast event and its toast report. An operation reports its own name unless the
 * product says otherwise, as Ethereum and Solana report the principal withdrawal as `claim`. A
 * step of a plan may report a flow of its own, as the Tron freeze does inside a stake.
 */
export const STAKING_TRANSACTION_FLOWS = [
    'stake',
    'unstake',
    'claim',
    'withdraw',
    'vote',
    'freeze',
] as const;

export const stakingTransactionFlowSchema = z.enum(STAKING_TRANSACTION_FLOWS);

export type StakingTransactionFlow = z.infer<typeof stakingTransactionFlowSchema>;

export const stakingProductDescriptorObjectSchema = z.strictObject({
    id: stakingProductIdSchema,
    name: z.string(),
    networkSymbol: networkSymbolSchema,
    networkType: stakingNetworkTypeSchema,
    asset: stakingProductAssetSchema,
    providerId: stakingProviderIdSchema,
    type: stakingProductTypeSchema,
    operations: z.array(stakingOperationSchema).readonly(),
    exclusivity: z.enum(STAKING_PRODUCT_EXCLUSIVITIES),
    rateKind: z.enum(STAKING_RATE_KINDS),
    rewardsKind: stakingRewardsKindSchema,
    limits: stakingProductLimitsSchema,
    options: z.array(stakingOptionFieldSchema).readonly(),
    consentKey: stakingConsentKeySchema.nullable(),
    platforms: stakingProductPlatformsSchema,
    messageSystemFeatures: z.partialRecord(stakingOperationSchema, z.string()),
    minFirmware: z.partialRecord(stakingOperationSchema, firmwareVersionSchema),
    transactionFlows: z.partialRecord(stakingOperationSchema, stakingTransactionFlowSchema),
    isCountedInAccountTotals: z.boolean(),
});

export const stakingProductDescriptorSchema = stakingProductDescriptorObjectSchema
    .refine(
        ({ id, networkSymbol, asset, providerId, type }) =>
            id ===
            `${networkSymbol}:${asset.kind === 'native' ? networkSymbol : asset.symbol}:${providerId}:${type}`,
        {
            error: 'Expected the product id to match the network symbol, asset, provider and type',
            path: ['id'],
        },
    )
    .refine(
        ({ operations, consentKey }) =>
            !operations.some(operation => operation === 'stake' || operation === 'redelegate') ||
            consentKey !== null,
        {
            error: 'Expected a consent key on a product that stakes or redelegates',
            path: ['consentKey'],
        },
    )
    .refine(
        ({ operations, platforms }) =>
            Object.values(platforms).every(
                support =>
                    support.access !== 'manage' ||
                    (support.operations ?? []).every(operation => operations.includes(operation)),
            ),
        {
            error: 'Expected the platform operations to be a subset of the product operations',
            path: ['platforms'],
        },
    )
    .refine(
        ({ operations, minFirmware }) =>
            typedObjectKeys(minFirmware).every(operation => operations.includes(operation)),
        {
            error: 'Expected a minimum firmware only for operations the product offers',
            path: ['minFirmware'],
        },
    )
    .refine(
        ({ operations, transactionFlows }) =>
            typedObjectKeys(transactionFlows).every(operation => operations.includes(operation)),
        {
            error: 'Expected a transaction flow only for operations the product offers',
            path: ['transactionFlows'],
        },
    );

export type StakingProductDescriptor = z.infer<typeof stakingProductDescriptorSchema>;
