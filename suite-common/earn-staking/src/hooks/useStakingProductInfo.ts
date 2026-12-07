import type { StakingProductId, StakingProductInfo } from '@suite-common/earn-staking-common';
import { skipToken, useQuery } from '@suite-common/react-query';

import { earnStakingQueryKeys } from '../queryKeys';

export type StakingProductInfoResult = {
    productInfo: StakingProductInfo | null;
    isPending: boolean;
};

const NO_PRODUCT_INFO: StakingProductInfoResult = { productInfo: null, isPending: false };

// Subscribes to the cache only: refreshStakingProductInfoThunk is the one place that fetches, so
// the query never runs from here, whatever the product.
export const useStakingProductInfo = (
    productId: StakingProductId | null,
): StakingProductInfoResult => {
    const { data, isPending } = useQuery<StakingProductInfo>({
        // A row without a product still calls the hook; it then watches the key prefix, which no
        // product's info is stored under, and never pends.
        queryKey: productId
            ? earnStakingQueryKeys.stakingProductInfo(productId).queryKey
            : earnStakingQueryKeys.stakingProductInfo._def,
        queryFn: skipToken,
        gcTime: Infinity,
    });

    if (productId === null) {
        return NO_PRODUCT_INFO;
    }

    return { productInfo: data ?? null, isPending };
};
