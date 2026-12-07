import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-defs';
import { useQuery } from '@suite-common/react-query';

import { earnStablecoinApiQueryKeys } from '../queryKeys';
import { getYield } from '../services';

interface UseYieldOpportunityProps<
    T extends YieldDtoV2[keyof YieldDtoV2] | YieldDtoV2 = YieldDtoV2,
> {
    select?: (yieldOpportunity: YieldDtoV2) => T;
}

export function useYieldOpportunity<
    T extends YieldDtoV2[keyof YieldDtoV2] | YieldDtoV2 = YieldDtoV2,
>(vaultId: string | undefined, { select }: UseYieldOpportunityProps<T> = {}) {
    return useQuery({
        enabled: Boolean(vaultId),
        ...earnStablecoinApiQueryKeys.yieldOpportunity(vaultId),
        queryFn: ({ queryKey: [, , id], signal }) =>
            getYield({
                routeParams: { vaultId: id! },
                signal,
            }),
        select,
    });
}
