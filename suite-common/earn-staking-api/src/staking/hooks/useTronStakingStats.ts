import { type ResponseError, type ResponseValidationError } from '@suite-common/http-client';
import { type UseQueryOptions, useQuery } from '@suite-common/react-query';

import { type TrxStats } from '../../api/types';
import { earnStakingApiQueryKeys } from '../queryKeys';
import { formatTronApr } from '../utils/tronAprUtils';

export function useTronStakingStats(
    queryOptions?: Omit<
        UseQueryOptions<
            TrxStats,
            ResponseError | ResponseValidationError,
            TrxStats,
            typeof earnStakingApiQueryKeys.tronStakingStats.queryKey
        >,
        'queryKey' | 'queryFn'
    >,
) {
    const stats = useQuery({
        ...earnStakingApiQueryKeys.tronStakingStats,
        ...queryOptions,
    });

    const maxApr = stats.data?.length ? Math.max(...stats.data.map(({ apr }) => apr)) : null;
    const formattedMaxApr = maxApr ? formatTronApr(maxApr) : null;

    return { stats, maxApr, formattedMaxApr };
}
