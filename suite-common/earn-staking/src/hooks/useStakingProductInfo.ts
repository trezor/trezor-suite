import type { StakingProductId, StakingProductInfo } from '@suite-common/earn-staking-common';
import { commonQueryKeys, skipToken, useQuery } from '@suite-common/react-query';
import { useServices } from '@trezor/dependency-injection';

import { injectStakingProductRepository } from '../repository/createStakingProductRepository';
import { getStakingProductInfoQueryOptions } from '../state/stakingProductInfoQuery';

export type StakingProductInfoResult = {
    productInfo: StakingProductInfo | null;
    isPending: boolean;
    /** The last fetch failed; `productInfo` keeps what an earlier one cached. */
    isError: boolean;
};

const NO_PRODUCT_INFO: StakingProductInfoResult = {
    productInfo: null,
    isPending: false,
    isError: false,
};

// A row without a product still calls the hook; it then watches a key no product has and never pends.
const NO_PRODUCT_KEY = 'none';

export const useStakingProductInfo = (
    productId: StakingProductId | null,
): StakingProductInfoResult => {
    const deps = useServices(injectStakingProductRepository);

    // Only the thunk starts a refresh. Its retries use the latest observer's query function.
    const { data, isPending, isError } = useQuery(
        productId === null
            ? { queryKey: commonQueryKeys.stakingProductInfo(NO_PRODUCT_KEY), queryFn: skipToken }
            : { ...getStakingProductInfoQueryOptions({ ...deps, productId }), enabled: false },
    );

    if (productId === null) {
        return NO_PRODUCT_INFO;
    }

    return { productInfo: data ?? null, isPending, isError };
};
