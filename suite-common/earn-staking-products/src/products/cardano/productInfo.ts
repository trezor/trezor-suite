import {
    type getCardanoPools,
    stakingCardanoPoolsQueryLimitMax,
} from '@suite-common/earn-staking-api';
import {
    type FetchProductInfoParams,
    type StakingProductInfo,
    type StakingProvider,
    stakingProductInfoSchema,
    stakingProductTargetSchema,
} from '@suite-common/earn-staking-common';

import { CARDANO_ACTIVATION_PERIOD_MAX_DAYS, CARDANO_EPOCH_DAYS } from './constants';

// The entry period is the longest activation: a delegation earns after one to two epochs, so the
// shortest is one reward period before it.
export const CARDANO_UNMANAGED_PRODUCT_INFO = stakingProductInfoSchema.parse({
    rate: null,
    entryPeriodDays: CARDANO_ACTIVATION_PERIOD_MAX_DAYS,
    exitPeriodDays: CARDANO_EPOCH_DAYS,
    rewardPeriodDays: CARDANO_EPOCH_DAYS,
    nextRewardAt: null,
    targets: [],
});

export type CardanoProductInfoDeps = {
    getCardanoPools: typeof getCardanoPools;
};

export type FetchCardanoProductInfoParams = FetchProductInfoParams & {
    provider: StakingProvider;
    poolIds: readonly string[];
};

export const fetchCardanoProductInfo = async (
    deps: CardanoProductInfoDeps,
    { abortSignal, provider, poolIds }: FetchCardanoProductInfoParams,
): Promise<StakingProductInfo> => {
    // The endpoint returns ten pools by default, most saturated first, which would cut off the
    // least saturated pool Suite promotes.
    const { pools } = await deps.getCardanoPools({
        signal: abortSignal,
        params: { limit: stakingCardanoPoolsQueryLimitMax },
    });

    // Only the bundled pools are targets: the position owns those alone, so the pool
    // a delegation is composed to is one the read model reads as the provider's.
    const targets = pools
        .map(pool => ({ ...pool, id: pool.id.toLowerCase() }))
        .filter(({ id }) => poolIds.includes(id))
        .filter(({ id }, index, ownPools) => ownPools.findIndex(pool => pool.id === id) === index)
        .flatMap(({ id, apy, saturation }) => {
            const target = {
                address: id,
                providerId: provider.id,
                ...(provider.name === undefined ? {} : { name: provider.name }),
                rate: apy,
                saturation,
            };

            // One pool the schema rejects, a negative rate or saturation, leaves the others listed.
            return stakingProductTargetSchema.safeParse(target).success ? [target] : [];
        });

    // New stake goes to the least saturated pool, so its APY is the one Suite promotes.
    const [leastSaturatedTarget] = targets.toSorted((a, b) => a.saturation - b.saturation);

    return stakingProductInfoSchema.parse({
        rate: leastSaturatedTarget?.rate ?? null,
        entryPeriodDays: CARDANO_ACTIVATION_PERIOD_MAX_DAYS,
        exitPeriodDays: CARDANO_EPOCH_DAYS,
        rewardPeriodDays: CARDANO_EPOCH_DAYS,
        nextRewardAt: null,
        targets,
    });
};
