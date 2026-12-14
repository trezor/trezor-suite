import type {
    FetchProductInfoParams,
    GetAmountBoundsParams,
    GetPositionParams,
    StakingProductAdapter,
    StakingProductDescriptor,
    StakingProvider,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { CardanoKitDeps } from '../../../kits/cardano/types';
import { CARDANO_EVERSTAKE_DEFAULT_POOL_ID } from '../constants';
import { createCardanoStakingOperations } from '../operations';
import { getCardanoProductPosition } from '../position';
import { type CardanoProductInfoDeps, fetchCardanoProductInfo } from '../productInfo';
import { getCardanoProductTransactions } from '../utils';
import { getCardanoEverstakeNativeProductAmountBounds } from './amountBounds';
import { createCardanoEverstakeNativeProductDescriptor } from './descriptor';

export type CardanoEverstakeNativeProductDeps = CardanoProductInfoDeps & CardanoKitDeps;

export type CreateCardanoEverstakeNativeProductParams = CardanoEverstakeNativeProductDeps & {
    networkSymbol: NetworkSymbol;
    provider: StakingProvider;
    messageSystemFeatures: StakingProductDescriptor['messageSystemFeatures'];
};

export const createCardanoEverstakeNativeProduct = ({
    networkSymbol,
    provider,
    messageSystemFeatures,
    ...deps
}: CreateCardanoEverstakeNativeProductParams): StakingProductAdapter => {
    const poolIds = provider.status === 'active' ? (provider.identities[networkSymbol] ?? []) : [];

    if (poolIds.length === 0) {
        throw new Error(`${provider.id} has no ${networkSymbol} pool`);
    }

    if (!poolIds.includes(CARDANO_EVERSTAKE_DEFAULT_POOL_ID)) {
        throw new Error(`${provider.id} does not run the default ${networkSymbol} pool`);
    }

    const descriptor = createCardanoEverstakeNativeProductDescriptor({
        networkSymbol,
        provider,
        messageSystemFeatures,
    });

    const fetchProductInfo = (params: FetchProductInfoParams) =>
        fetchCardanoProductInfo(deps, { ...params, provider, poolIds });

    const getPosition = (params: GetPositionParams) =>
        getCardanoProductPosition({
            ...params,
            descriptor,
            provider,
            ownsPool: poolId => poolId !== null && poolIds.includes(poolId),
            ownsPendingFirstStake: true,
        });

    const getAmountBounds = (params: GetAmountBoundsParams) =>
        getCardanoEverstakeNativeProductAmountBounds({ ...params, limits: descriptor.limits });

    const delegationPools = { poolIds, defaultPoolId: CARDANO_EVERSTAKE_DEFAULT_POOL_ID };
    const operations = createCardanoStakingOperations({ descriptor, delegationPools }, deps);

    return {
        descriptor,
        fetchProductInfo,
        getPosition,
        getTransactions: getCardanoProductTransactions,
        getAmountBounds,
        ...operations,
    };
};
