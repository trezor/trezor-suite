import type {
    GetAmountBoundsParams,
    GetPositionParams,
    StakingProductAdapter,
    StakingProductDescriptor,
    StakingProvider,
} from '@suite-common/earn-staking-common';
import type { NetworkSymbol } from '@trezor/network-module-types';

import type { CardanoKitDeps } from '../../../kits/cardano/types';
import { externalProvider } from '../../../providers/external';
import { createCardanoStakingOperations } from '../operations';
import { getCardanoProductPosition } from '../position';
import { CARDANO_UNMANAGED_PRODUCT_INFO } from '../productInfo';
import { getCardanoProductTransactions } from '../utils';
import { getCardanoExternalNativeProductAmountBounds } from './amountBounds';
import { createCardanoExternalNativeProductDescriptor } from './descriptor';

export type CardanoExternalNativeProductDeps = CardanoKitDeps;

export type CreateCardanoExternalNativeProductParams = CardanoExternalNativeProductDeps & {
    networkSymbol: NetworkSymbol;
    managedProviders: readonly StakingProvider[];
    messageSystemFeatures: StakingProductDescriptor['messageSystemFeatures'];
};

export const createCardanoExternalNativeProduct = ({
    networkSymbol,
    managedProviders,
    messageSystemFeatures,
    ...deps
}: CreateCardanoExternalNativeProductParams): StakingProductAdapter => {
    const managedPoolIds = managedProviders.flatMap(
        provider => provider.identities[networkSymbol] ?? [],
    );

    const descriptor = createCardanoExternalNativeProductDescriptor({
        networkSymbol,
        messageSystemFeatures,
    });

    const fetchProductInfo = () => Promise.resolve(CARDANO_UNMANAGED_PRODUCT_INFO);

    // A registered stake key without a pool is not delegated to any managed provider either.
    const getPosition = (params: GetPositionParams) =>
        getCardanoProductPosition({
            ...params,
            descriptor,
            provider: externalProvider,
            ownsPool: poolId => poolId === null || !managedPoolIds.includes(poolId),
            ownsPendingFirstStake: false,
        });

    const getAmountBounds = (params: GetAmountBoundsParams) =>
        getCardanoExternalNativeProductAmountBounds(params);

    // An outside pool takes no new delegation here: a stake moves the key to the Everstake product.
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
