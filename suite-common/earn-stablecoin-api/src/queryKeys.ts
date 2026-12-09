import type { MerklUsersRewardsRequestBody, YieldDtoV2 } from '@suite-common/earn-stablecoin-defs';
import { createQueryKeys } from '@suite-common/react-query';

// The `Exclude` makes declarations name this alias instead of inlining the ~100 network names.
export type YieldNetwork = Exclude<YieldDtoV2['network'], never>;

export const earnStablecoinApiQueryKeys = createQueryKeys('earnStablecoinApi', {
    yieldOpportunity: (vaultId: string | undefined) => [vaultId],
    yieldOpportunitiesList: (limit: number) => [limit],
    yieldOpportunitiesByAddress: (
        outputToken: string | undefined,
        network: YieldNetwork | undefined,
    ) => [outputToken, network],
    merklRewards: (entries: MerklUsersRewardsRequestBody) => [entries],
});
