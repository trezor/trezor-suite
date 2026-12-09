import type { MerklUsersRewardsRequestBody, YieldDtoV2 } from '@suite-common/earn-stablecoin-defs';
import { createQueryKeys, skipToken } from '@suite-common/react-query';

import { queriesStaleTime } from './config';
import { getMerklUsersRewards, getYield, getYields } from './services';

// The `Exclude` makes declarations name this alias instead of inlining the ~100 network names.
export type YieldNetwork = Exclude<YieldDtoV2['network'], never>;

const stableEmptyArray: YieldDtoV2[] = [];

export const earnStablecoinApiQueryKeys = createQueryKeys('earnStablecoinApi', {
    yieldOpportunity: (vaultId: string | undefined) => ({
        queryKey: [vaultId],
        queryFn: vaultId
            ? ({ signal }) => getYield({ routeParams: { vaultId }, signal })
            : skipToken,
    }),
    yieldOpportunitiesList: (limit: number) => ({
        queryKey: [limit],
        queryFn: async ({ signal }) => {
            const { items } = await getYields({
                params: { offset: 0, limit, sort: 'statusEnterDesc' },
                signal,
            });

            return items ?? stableEmptyArray;
        },
        staleTime: queriesStaleTime.getYieldOpportunities,
    }),
    yieldOpportunitiesByAddress: (
        outputToken: string | undefined,
        network: YieldNetwork | undefined,
    ) => ({
        queryKey: [outputToken, network],
        queryFn: outputToken
            ? async ({ signal }) => {
                  const { items } = await getYields({
                      params: { offset: 0, limit: 1, outputTokens: [outputToken], network },
                      signal,
                  });

                  return items?.[0] ?? null;
              }
            : skipToken,
    }),
    merklRewards: (entries: MerklUsersRewardsRequestBody) => ({
        queryKey: [entries],
        queryFn: ({ signal }) => getMerklUsersRewards({ body: entries, signal }),
        staleTime: queriesStaleTime.getMerklRewards,
    }),
});
