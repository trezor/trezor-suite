import { type ResponseError, type ResponseValidationError } from '@suite-common/http-client';
import { type UseQueryOptions, useQuery } from '@suite-common/react-query';

import { type TrxStats } from '../../api/types';
import { earnStakingApiQueryKeys } from '../queryKeys';
import { getTronStakingStats } from '../services';
import { formatTronApr } from '../utils/tronAprUtils';

export function useTronStakingStats(
    queryOptions?: Partial<UseQueryOptions<TrxStats, ResponseError | ResponseValidationError>>,
) {
    const stats = useQuery({
        staleTime: 5 * 60 * 1000, // 5 minutes
        ...queryOptions,
        queryKey: earnStakingApiQueryKeys.tronStakingStats.queryKey,
        // The staking product info shares this key, so leaving the signal unread keeps an unmount
        // from cancelling its request.
        queryFn: () => getTronStakingStats(),
    });

    const maxApr = stats.data?.length ? Math.max(...stats.data.map(({ apr }) => apr)) : null;
    const formattedMaxApr = maxApr ? formatTronApr(maxApr) : null;

    return { stats, maxApr, formattedMaxApr };
}
