import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-defs';
import { useQuery } from '@suite-common/react-query';

import { earnStablecoinApiQueryKeys } from '../queryKeys';

interface UseYieldOpportunityProps<
    T extends YieldDtoV2[keyof YieldDtoV2] | YieldDtoV2 = YieldDtoV2,
> {
    select?: (yieldOpportunity: YieldDtoV2) => T;
}

export function useYieldOpportunity<
    T extends YieldDtoV2[keyof YieldDtoV2] | YieldDtoV2 = YieldDtoV2,
>(vaultId: string | undefined, { select }: UseYieldOpportunityProps<T> = {}) {
    return useQuery({
        ...earnStablecoinApiQueryKeys.yieldOpportunity(vaultId),
        enabled: Boolean(vaultId),
        select,
    });
}
