import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-defs';
import { type UseQueryResult, useQuery } from '@suite-common/react-query';

import { YIELD_OPPORTUNITIES_DEFAULT_LIMIT, queriesStaleTime } from '../config';
import { earnStablecoinApiQueryKeys } from '../queryKeys';
import { getYields } from '../services';

type UseAllYieldOpportunitiesProps = {
    limit?: number;
    enabled?: boolean;
};

const stableEmptyArray: YieldDtoV2[] = [];

export const useAllYieldOpportunities = ({
    limit = YIELD_OPPORTUNITIES_DEFAULT_LIMIT,
    enabled = true,
}: UseAllYieldOpportunitiesProps = {}): UseQueryResult<YieldDtoV2[], Error> =>
    useQuery({
        ...earnStablecoinApiQueryKeys.yieldOpportunitiesList(limit),
        queryFn: async ({ queryKey: [, , pageLimit], signal }) => {
            const { items } = await getYields({
                params: { offset: 0, limit: pageLimit, sort: 'statusEnterDesc' },
                signal,
            });

            return items ?? stableEmptyArray;
        },
        enabled,
        staleTime: queriesStaleTime.getYieldOpportunities,
    });
