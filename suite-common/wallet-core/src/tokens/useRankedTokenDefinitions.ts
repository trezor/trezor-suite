import { useSelector } from 'react-redux';

import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { SILENT_QUERY_META, commonQueryKeys, useQuery } from '@suite-common/react-query';
import {
    type RankedTokenStructure,
    fetchRankedTokenDefinitions,
} from '@suite-common/token-definitions';

type UseRankedTokenDefinitionsParams<TData> = {
    isFetchEnabled: boolean;
    isSilent?: boolean;
    select?: (definitions: RankedTokenStructure) => TData;
};

export const useRankedTokenDefinitions = <TData = RankedTokenStructure>({
    isFetchEnabled,
    isSilent = false,
    select,
}: UseRankedTokenDefinitionsParams<TData>) => {
    const isBitcoinOnlyFirmware = useSelector(selectHasBitcoinOnlyFirmware);

    return useQuery({
        queryKey: commonQueryKeys.rankedTokenDefinitions(),
        queryFn: ({ signal }) => fetchRankedTokenDefinitions({ signal }),
        enabled: isFetchEnabled && !isBitcoinOnlyFirmware,
        meta: isSilent ? SILENT_QUERY_META : undefined,
        staleTime: Infinity,
        gcTime: Infinity,
        select,
    });
};
