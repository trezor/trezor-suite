import { String, discriminatedUnion, literal, object, regex } from '@evolu/common';

import type { NetworkSymbol } from '@trezor/network-module-types';

import { NonEmptyString } from './primitiveSchemas';

export const STAKING_ASSET_SYMBOL_PATTERN = /^[a-z0-9][a-z0-9.-]*$/;

export const StakingAssetSymbol = regex('StakingAssetSymbol', STAKING_ASSET_SYMBOL_PATTERN)(String);

export type StakingAssetSymbol = typeof StakingAssetSymbol.Output;

export const STAKING_PRODUCT_ASSET_KINDS = ['native', 'token'] as const;

export const StakingProductAsset = discriminatedUnion(
    'kind',
    object({ kind: literal('native') }),
    object({
        kind: literal('token'),
        symbol: StakingAssetSymbol,
        contract: NonEmptyString,
    }),
);

export type StakingProductAsset = typeof StakingProductAsset.Output;

export type StakingProductAssetParams = {
    networkSymbol: NetworkSymbol;
    asset: StakingProductAsset;
};

export const getStakingAssetSymbol = ({ networkSymbol, asset }: StakingProductAssetParams) =>
    asset.kind === 'native' ? StakingAssetSymbol.orThrow(networkSymbol) : asset.symbol;
