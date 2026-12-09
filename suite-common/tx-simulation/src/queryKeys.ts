import { createQueryKeys, skipToken } from '@suite-common/react-query';

import { getBlockaidClient } from './client';
import { scanNetworkTx } from './scanNetworkTx';
import type { GetTxSimulationParams } from './utils';

export const txSimulationQueryKeys = createQueryKeys('txSimulation', {
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- the method is derived from the same params, so the params alone identify the scan
    networkScan: (input: GetTxSimulationParams) => ({
        queryKey: [input?.params],
        queryFn: input ? () => scanNetworkTx(input) : skipToken,
    }),
    dappScan: (url: string | undefined) => ({
        queryKey: [url],
        queryFn: url
            ? async () => {
                  const client = await getBlockaidClient();
                  const scanResult = await client.site.scan({ url });
                  const isMalicious = scanResult?.status === 'hit' && scanResult.is_malicious;

                  return { ...scanResult, isMalicious };
              }
            : skipToken,
    }),
});
