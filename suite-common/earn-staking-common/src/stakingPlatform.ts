import { array, discriminatedUnion, literal, object, optional, undefinedOr, union } from '@evolu/common';

import { StakingOperation } from './stakingOperation';

export const STAKING_PLATFORMS = ['desktop', 'mobile'] as const;

export const StakingPlatform = union(...STAKING_PLATFORMS);

export type StakingPlatform = typeof StakingPlatform.Output;

export const StakingPlatformSupport = discriminatedUnion(
    'access',
    object({
        access: literal('manage'),
        operations: optional(undefinedOr(array(StakingOperation))),
    }),
    object({ access: literal('read-only') }),
    object({ access: literal('listed') }),
    object({ access: literal('hidden') }),
);

export type StakingPlatformSupport = typeof StakingPlatformSupport.Output;

export type StakingProductAccess = StakingPlatformSupport['access'];

// Every platform is required, which an Evolu record with literal keys does not express.
export const StakingProductPlatforms = object({
    desktop: StakingPlatformSupport,
    mobile: StakingPlatformSupport,
});

export type StakingProductPlatforms = typeof StakingProductPlatforms.Output;
