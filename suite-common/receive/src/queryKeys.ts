import { createQueryKeys } from '@suite-common/react-query';
import { fetchRankedTokenDefinitions } from '@suite-common/token-definitions';

export const receiveQueryKeys = createQueryKeys('receive', {
    rankedTokenDefinitions: {
        queryFn: ({ signal }) => fetchRankedTokenDefinitions({ signal }),
        staleTime: Infinity,
        gcTime: Infinity,
    },
});
