import type { StakingProductId, StakingProductInfo } from '@suite-common/earn-staking-common';
import { type QueryClient } from '@suite-common/react-query';

import { earnStakingQueryKeys } from '../queryKeys';

export const getCachedStakingProductInfo = (
    queryClient: QueryClient,
    productId: StakingProductId,
): StakingProductInfo | null =>
    queryClient.getQueryData(earnStakingQueryKeys.stakingProductInfo(productId).queryKey) ?? null;
