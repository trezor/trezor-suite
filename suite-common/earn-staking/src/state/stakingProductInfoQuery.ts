import type { StakingProductId, StakingProductInfo } from '@suite-common/earn-staking-common';
import { type QueryClient, SILENT_QUERY_META, queryOptions } from '@suite-common/react-query';

import { earnStakingQueryKeys } from '../queryKeys';
import type { StakingProductRepositoryDep } from '../repository/createStakingProductRepository';

type StakingProductInfoQueryParams = StakingProductRepositoryDep & {
    productId: StakingProductId;
};

export const getStakingProductInfoQueryOptions = ({
    stakingProductRepository,
    productId,
}: StakingProductInfoQueryParams) =>
    queryOptions({
        queryKey: earnStakingQueryKeys.stakingProductInfo(productId).queryKey,
        queryFn: ({ signal }): Promise<StakingProductInfo> =>
            stakingProductRepository.get(productId).fetchProductInfo({ abortSignal: signal }),
        gcTime: Infinity,
        networkMode: 'always',
        meta: SILENT_QUERY_META,
    });

export const getCachedStakingProductInfo = (
    queryClient: QueryClient,
    productId: StakingProductId,
): StakingProductInfo | null =>
    queryClient.getQueryData<StakingProductInfo>(
        earnStakingQueryKeys.stakingProductInfo(productId).queryKey,
    ) ?? null;
