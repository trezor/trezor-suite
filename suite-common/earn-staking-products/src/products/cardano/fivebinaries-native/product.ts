import type {
    GetAmountBoundsParams,
    GetPositionParams,
    StakingProductAdapter,
    StakingProductDescriptor,
    StakingProvider,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { CardanoKitDeps } from '../../../kits/cardano/types';
import { createCardanoStakingOperations } from '../operations';
import { getCardanoProductPosition } from '../position';
import { CARDANO_UNMANAGED_PRODUCT_INFO } from '../productInfo';
import { getCardanoProductTransactions } from '../utils';
import { getCardanoFivebinariesNativeProductAmountBounds } from './amountBounds';
import { createCardanoFivebinariesNativeProductDescriptor } from './descriptor';

export type CardanoFivebinariesNativeProductDeps = CardanoKitDeps;

export type CreateCardanoFivebinariesNativeProductParams = CardanoFivebinariesNativeProductDeps & {
    networkSymbol: NetworkSymbol;
    provider: StakingProvider;
    messageSystemFeatures: StakingProductDescriptor['messageSystemFeatures'];
};

export const createCardanoFivebinariesNativeProduct = ({
    networkSymbol,
    provider,
    messageSystemFeatures,
    ...deps
}: CreateCardanoFivebinariesNativeProductParams): StakingProductAdapter => {
    const poolIds = provider.status === 'retired' ? (provider.identities[networkSymbol] ?? []) : [];

    if (poolIds.length === 0) {
        throw new Error(`${provider.id} has no retired ${networkSymbol} pool`);
    }

    const descriptor = createCardanoFivebinariesNativeProductDescriptor({
        networkSymbol,
        provider,
        messageSystemFeatures,
    });

    const fetchProductInfo = () => Promise.resolve(CARDANO_UNMANAGED_PRODUCT_INFO);

    const getPosition = (params: GetPositionParams) =>
        getCardanoProductPosition({
            ...params,
            descriptor,
            provider,
            ownsPool: poolId => poolId !== null && poolIds.includes(poolId),
            ownsPendingFirstStake: false,
        });

    const getAmountBounds = (params: GetAmountBoundsParams) =>
        getCardanoFivebinariesNativeProductAmountBounds(params);

    // The retired pools take no new delegation: a stake moves the key to the Everstake product.
    const operations = createCardanoStakingOperations({ descriptor, delegationPools: null }, deps);

    return {
        descriptor,
        fetchProductInfo,
        getPosition,
        getTransactions: getCardanoProductTransactions,
        getAmountBounds,
        ...operations,
    };
};
