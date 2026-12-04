import { type Brand, String, createType, err, object, ok, union } from '@evolu/common';

import { NetworkSymbol } from './primitiveSchemas';
import {
    StakingAssetSymbol,
    type StakingProductAsset,
    getStakingAssetSymbol,
} from './stakingProductAsset';
import { StakingProviderId } from './stakingProvider';

export const STAKING_PRODUCT_TYPES = ['native', 'pooled', 'liquid'] as const;

export const StakingProductType = union(...STAKING_PRODUCT_TYPES);

export type StakingProductType = typeof StakingProductType.Output;

export type StakingProductIdInput = {
    networkSymbol: NetworkSymbol;
    asset: StakingProductAsset;
    providerId: StakingProviderId;
    type: StakingProductType;
};

const StakingProductIdParts = object({
    networkSymbol: NetworkSymbol,
    assetSymbol: StakingAssetSymbol,
    providerId: StakingProviderId,
    type: StakingProductType,
});

export type StakingProductIdParts = typeof StakingProductIdParts.Output;

export const parseStakingProductId = (value: string): StakingProductIdParts | null => {
    const [networkSymbol, assetSymbol, providerId, type, ...rest] = value.split(':');

    if (rest.length) return null;

    const result = StakingProductIdParts.fromUnknown({
        networkSymbol,
        assetSymbol,
        providerId,
        type,
    });

    return result.ok ? result.value : null;
};

const isStakingProductId = (
    value: string,
): value is `${string}:${string}:${string}:${StakingProductType}` & Brand<'StakingProductId'> =>
    parseStakingProductId(value) !== null;

export const StakingProductId = createType(
    'StakingProductId',
    String,
    value =>
        isStakingProductId(value) ? ok(value) : err({ type: 'StakingProductId' as const, value }),
    () => 'The value is not a staking product id in the form symbol:asset:provider:type.',
);

export type StakingProductId = typeof StakingProductId.Output;

export const getStakingProductId = ({
    networkSymbol,
    asset,
    providerId,
    type,
}: StakingProductIdInput) =>
    StakingProductId.orThrow(
        `${networkSymbol}:${getStakingAssetSymbol({ networkSymbol, asset })}:${providerId}:${type}`,
    );
