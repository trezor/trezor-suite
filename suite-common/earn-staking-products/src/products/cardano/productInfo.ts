import {
    type getCardanoPools,
    stakingCardanoPoolsQueryLimitMax,
} from '@suite-common/earn-staking-api';
import {
    type FetchProductInfoParams,
    type StakingProvider,
    StakingProductInfo,
    StakingProductTarget,
} from '@suite-common/earn-staking-common';

import { CARDANO_EPOCH_DAYS } from './constants';

export const CARDANO_UNMANAGED_PRODUCT_INFO = StakingProductInfo.orThrow({
    rate: null,
    entryPeriodDays: null,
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
                name: provider.name,
                rate: apy,
                saturation,
            };

            // One pool the schema rejects, a negative rate or saturation, leaves the others listed.
            return StakingProductTarget.fromUnknown(target).ok ? [target] : [];
        });

    // New stake goes to the least saturated pool, so its APY is the one Suite promotes.
    const [leastSaturatedTarget] = targets.toSorted((a, b) => a.saturation - b.saturation);

    return StakingProductInfo.orThrow({
        rate: leastSaturatedTarget?.rate ?? null,
        entryPeriodDays: null,
        exitPeriodDays: CARDANO_EPOCH_DAYS,
        rewardPeriodDays: CARDANO_EPOCH_DAYS,
        nextRewardAt: null,
        targets,
    });
};
