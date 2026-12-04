import {
    Number,
    String,
    array,
    createType,
    err,
    nullOr,
    object,
    ok,
    optional,
    undefinedOr,
} from '@evolu/common';

import { NonEmptyString, NonNegativeNumber, Timestamp } from './primitiveSchemas';
import { StakingProviderId } from './stakingProvider';

export const StakingProductTarget = object({
    address: NonEmptyString,
    providerId: StakingProviderId,
    name: optional(undefinedOr(String)),
    rate: nullOr(NonNegativeNumber),
    saturation: nullOr(NonNegativeNumber),
});

export type StakingProductTarget = typeof StakingProductTarget.Output;

export const StakingProductInfo = object({
    rate: nullOr(NonNegativeNumber),
    entryPeriodDays: nullOr(Number),
    exitPeriodDays: nullOr(Number),
    rewardPeriodDays: nullOr(Number),
    nextRewardAt: nullOr(Timestamp),
    targets: createType(
        'UniqueStakingTargetAddresses',
        array(StakingProductTarget),
        targets =>
            new Set(targets.map(({ address }) => address)).size === targets.length
                ? ok(targets)
                : err({ type: 'UniqueStakingTargetAddresses' as const, value: targets }),
        () => 'Expected every target to have its own address.',
    ),
});

export type StakingProductInfo = typeof StakingProductInfo.Output;
