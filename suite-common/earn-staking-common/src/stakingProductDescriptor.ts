import {
    Boolean,
    String,
    array,
    createType,
    err,
    nullOr,
    object,
    ok,
    record,
    templateLiteral,
    union,
} from '@evolu/common';

import { typedObjectKeys } from '@trezor/utils';

import { FirmwareVersion, NetworkSymbol, NonEmptyString } from './primitiveSchemas';
import { StakingAmount } from './stakingAmount';
import { StakingOperation } from './stakingOperation';
import { StakingProductPlatforms } from './stakingPlatform';
import { StakingProductAsset } from './stakingProductAsset';
import { StakingProductId, StakingProductType } from './stakingProductId';
import { StakingProviderId } from './stakingProvider';

export const StakingProductLimits = object({
    minStakeAmount: StakingAmount,
    maxStakeAmount: StakingAmount,
    minWithdrawalAmount: StakingAmount,
    feeBufferBalance: StakingAmount,
    minBalanceForStaking: StakingAmount,
    minStakeAmountForDashboard: StakingAmount,
    registrationDeposit: StakingAmount,
});

export type StakingProductLimits = typeof StakingProductLimits.Output;

export const STAKING_OPTION_KINDS = ['boolean', 'choice', 'allocation'] as const;

export const StakingOptionField = object({
    key: NonEmptyString,
    kind: union(...STAKING_OPTION_KINDS),
});

export type StakingOptionField = typeof StakingOptionField.Output;

export const StakingConsentKey = templateLiteral('staking:', String);

export type StakingConsentKey = typeof StakingConsentKey.Output;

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

export const StakingRewardsKind = union(...STAKING_REWARDS_KINDS);

export type StakingRewardsKind = typeof StakingRewardsKind.Output;

const StakingProductDescriptorObject = object({
    id: StakingProductId,
    name: String,
    networkSymbol: NetworkSymbol,
    asset: StakingProductAsset,
    providerId: StakingProviderId,
    type: StakingProductType,
    operations: array(StakingOperation),
    exclusivity: union(...STAKING_PRODUCT_EXCLUSIVITIES),
    rateKind: union(...STAKING_RATE_KINDS),
    rewardsKind: StakingRewardsKind,
    limits: StakingProductLimits,
    options: array(StakingOptionField),
    consentKey: nullOr(StakingConsentKey),
    platforms: StakingProductPlatforms,
    messageSystemFeatures: record(StakingOperation, String),
    minFirmware: record(StakingOperation, FirmwareVersion),
    isCountedInAccountTotals: Boolean,
});

const StakingProductDescriptorWithMatchingId = createType(
    'StakingProductIdMismatch',
    StakingProductDescriptorObject,
    descriptor => {
        const { id, networkSymbol, asset, providerId, type } = descriptor;
        const assetSymbol = asset.kind === 'native' ? networkSymbol : asset.symbol;

        return id === `${networkSymbol}:${assetSymbol}:${providerId}:${type}`
            ? ok(descriptor)
            : err({ type: 'StakingProductIdMismatch' as const, value: descriptor });
    },
    () => 'Expected the product id to match the network symbol, asset, provider and type.',
    { path: ['id'] },
);

const StakingProductDescriptorWithConsentKey = createType(
    'StakingConsentKeyMissing',
    StakingProductDescriptorWithMatchingId,
    descriptor =>
        !descriptor.operations.some(
            operation => operation === 'stake' || operation === 'redelegate',
        ) || descriptor.consentKey !== null
            ? ok(descriptor)
            : err({ type: 'StakingConsentKeyMissing' as const, value: descriptor }),
    () => 'Expected a consent key on a product that stakes or redelegates.',
    { path: ['consentKey'] },
);

const StakingProductDescriptorWithPlatformOperations = createType(
    'StakingPlatformOperationUnoffered',
    StakingProductDescriptorWithConsentKey,
    descriptor =>
        Object.values(descriptor.platforms).every(
            support =>
                support.access !== 'manage' ||
                (support.operations ?? []).every(operation =>
                    descriptor.operations.includes(operation),
                ),
        )
            ? ok(descriptor)
            : err({ type: 'StakingPlatformOperationUnoffered' as const, value: descriptor }),
    () => 'Expected the platform operations to be a subset of the product operations.',
    { path: ['platforms'] },
);

export const StakingProductDescriptor = createType(
    'StakingMinFirmwareOperationUnoffered',
    StakingProductDescriptorWithPlatformOperations,
    descriptor =>
        typedObjectKeys(descriptor.minFirmware).every(operation =>
            descriptor.operations.includes(operation),
        )
            ? ok(descriptor)
            : err({ type: 'StakingMinFirmwareOperationUnoffered' as const, value: descriptor }),
    () => 'Expected a minimum firmware only for operations the product offers.',
    { path: ['minFirmware'] },
);

export type StakingProductDescriptor = typeof StakingProductDescriptor.Output;
