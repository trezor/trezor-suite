import { commonQueryKeys, useQuery } from '@suite-common/react-query';

import { getTronStakingStats } from '../services';

export function useTronStakingStats() {
    const stats = useQuery({
        staleTime: 5 * 60 * 1000, // 5 minutes
        queryKey: commonQueryKeys.tronStakingStats(),
        // The staking product info shares this key, so leaving the signal unread keeps an unmount
        // from cancelling its request.
        queryFn: () => getTronStakingStats(),
    });

    return { stats };
}
