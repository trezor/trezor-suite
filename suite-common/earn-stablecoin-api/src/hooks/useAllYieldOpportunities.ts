import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-defs';
import { type UseQueryResult, useQuery } from '@suite-common/react-query';

import { YIELD_OPPORTUNITIES_DEFAULT_LIMIT } from '../config';
import { earnStablecoinApiQueryKeys } from '../queryKeys';

type UseAllYieldOpportunitiesProps = {
    limit?: number;
    enabled?: boolean;
};

export const useAllYieldOpportunities = ({
    limit = YIELD_OPPORTUNITIES_DEFAULT_LIMIT,
    enabled = true,
}: UseAllYieldOpportunitiesProps = {}): UseQueryResult<YieldDtoV2[], Error> =>
    useQuery({
        ...earnStablecoinApiQueryKeys.yieldOpportunitiesList(limit),
        enabled,
    });
