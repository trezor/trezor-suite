import { type StakingCardanoPoolDelegationPayload } from '@suite/analytics';
import {
    type StakingPlan,
    type StakingPosition,
    type StakingProductInfo,
} from '@suite-common/earn-staking-common';
import { EVERSTAKE_POOL_NAMES } from '@suite-common/wallet-config';

const getPoolName = (poolId: string) => EVERSTAKE_POOL_NAMES[poolId] ?? poolId;

type GetStakingCardanoPoolDelegationParams = {
    plan: StakingPlan;
    /** The account's position before the delegation, which names the pool it leaves. */
    position: StakingPosition | null;
    productInfo: StakingProductInfo | null;
};

export const getStakingCardanoPoolDelegation = ({
    plan,
    position,
    productInfo,
}: GetStakingCardanoPoolDelegationParams): StakingCardanoPoolDelegationPayload | undefined => {
    const [toPool] = plan.targets;

    if (plan.operation !== 'stake' || toPool === undefined) return undefined;

    const fromPool = position?.targets[0];
    const pools = productInfo?.targets ?? [];

    return {
        fromPool: fromPool === undefined ? undefined : getPoolName(fromPool.address),
        toPool: getPoolName(toPool.address),
        toPoolSaturation:
            pools.find(({ address }) => address === toPool.address)?.saturation ?? undefined,
        poolsDataAvailable: pools.length > 0,
        isEverstakeToEverstake:
            fromPool !== undefined &&
            fromPool.address !== toPool.address &&
            fromPool.providerId === toPool.providerId,
    };
};
