import { useQuery } from '@suite-common/react-query';

import { getBlockaidClient } from '../client';
import { txSimulationQueryKeys } from '../queryKeys';

export const useDappScan = (url?: string) =>
    useQuery({
        enabled: Boolean(url),
        ...txSimulationQueryKeys.dappScan(url),
        queryFn: async ({ queryKey: [, , siteUrl] }) => {
            const client = await getBlockaidClient();
            const scanResult = await client.site.scan({ url: siteUrl! });
            const isMalicious = scanResult?.status === 'hit' && scanResult.is_malicious;

            return {
                ...scanResult,
                isMalicious,
            };
        },
    });
