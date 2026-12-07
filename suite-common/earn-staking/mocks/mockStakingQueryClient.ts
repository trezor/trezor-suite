import type { StakingProductId, StakingProductInfo } from '@suite-common/earn-staking-common';
import { type QueryClient, createQueryClient } from '@suite-common/react-query';
import { typedObjectEntries } from '@trezor/utils';

import { earnStakingQueryKeys } from '../src/queryKeys';

type MockStakingQueryClientParams = {
    productInfo?: Partial<Record<StakingProductId, StakingProductInfo>>;
};

export const mockStakingQueryClient = ({
    productInfo = {},
}: MockStakingQueryClientParams = {}): QueryClient => {
    const queryClient = createQueryClient({ shouldRefetchOnEvents: false });

    typedObjectEntries(productInfo).forEach(([productId, info]) => {
        if (info === undefined) return;

        queryClient.setQueryData(earnStakingQueryKeys.stakingProductInfo(productId).queryKey, info);
    });

    return queryClient;
};
