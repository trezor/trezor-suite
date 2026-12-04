import {
    String,
    createType,
    discriminatedUnion,
    err,
    literal,
    nullOr,
    object,
    ok,
    optional,
    undefinedOr,
    record,
    union,
} from '@evolu/common';

import type { FeeLevel } from '@trezor/connect-common';

import { NonEmptyString, NonNegativeInteger } from './primitiveSchemas';
import { StakingAmount } from './stakingAmount';

// Bitcoin's economy tier has no staking counterpart: every staking
// network composes low, normal and high, or a single normal level.
export const STAKING_FEE_LEVEL_LABELS = [
    'low',
    'normal',
    'high',
    'custom',
] as const satisfies readonly FeeLevel['label'][];

export const StakingFeeLevelLabel = union(...STAKING_FEE_LEVEL_LABELS);

export type StakingFeeLevelLabel = typeof StakingFeeLevelLabel.Output;

export const StakingFeeRate = createType(
    'StakingFeeRate',
    String,
    value =>
        /^\d+(\.\d+)?$/.test(value) ? ok(value) : err({ type: 'StakingFeeRate' as const, value }),
    () => 'The value is not a decimal fee rate.',
);

export const StakingFeeLimit = createType(
    'StakingFeeLimit',
    String,
    value => (/^\d+$/.test(value) ? ok(value) : err({ type: 'StakingFeeLimit' as const, value })),
    () => 'The value is not an integer fee limit.',
);

export const StakingFeeLevelExtras = object({
    bytes: optional(undefinedOr(NonNegativeInteger)),
    estimatedFeeLimit: optional(undefinedOr(StakingFeeLimit)),
    maxFeePerGas: optional(undefinedOr(StakingFeeRate)),
    maxPriorityFeePerGas: optional(undefinedOr(StakingFeeRate)),
});

export type StakingFeeLevelExtras = typeof StakingFeeLevelExtras.Output;

export const StakingFinalFeeLevel = object({
    type: literal('final'),
    fee: StakingAmount,
    totalSpent: StakingAmount,
    feePerUnit: nullOr(StakingFeeRate),
    feeLimit: nullOr(StakingFeeLimit),
    max: nullOr(StakingAmount),
    extras: StakingFeeLevelExtras,
});

export type StakingFinalFeeLevel = typeof StakingFinalFeeLevel.Output;

export const StakingErrorFeeLevel = object({
    type: literal('error'),
    error: NonEmptyString,
    errorMessage: nullOr(
        object({
            id: NonEmptyString,
            values: optional(undefinedOr(record(String, String))),
        }),
    ),
});

export type StakingErrorFeeLevel = typeof StakingErrorFeeLevel.Output;

export const StakingFeeLevel = discriminatedUnion(StakingFinalFeeLevel, StakingErrorFeeLevel);

export type StakingFeeLevel = typeof StakingFeeLevel.Output;

export const StakingFeeLevels = createType(
    'StakingNormalFeeLevelMissing',
    record(StakingFeeLevelLabel, StakingFeeLevel),
    levels =>
        levels.normal !== undefined
            ? ok(levels)
            : err({ type: 'StakingNormalFeeLevelMissing' as const, value: levels }),
    () => 'A normal fee level is required.',
    { path: ['normal'] },
);

export type StakingFeeLevels = typeof StakingFeeLevels.Output;

export const StakingCustomFee = createType(
    'StakingCustomFeeGasPair',
    object({
        feePerUnit: StakingFeeRate,
        feeLimit: optional(undefinedOr(StakingFeeLimit)),
        maxFeePerGas: optional(undefinedOr(StakingFeeRate)),
        maxPriorityFeePerGas: optional(undefinedOr(StakingFeeRate)),
    }),
    fee =>
        (fee.maxFeePerGas === undefined) === (fee.maxPriorityFeePerGas === undefined)
            ? ok(fee)
            : err({ type: 'StakingCustomFeeGasPair' as const, value: fee }),
    () => 'maxFeePerGas and maxPriorityFeePerGas are set together or not at all.',
    { path: ['maxPriorityFeePerGas'] },
);

export type StakingCustomFee = typeof StakingCustomFee.Output;
