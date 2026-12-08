import { type YieldDtoV2, type YieldDtoV2Output } from '@suite-common/earn-stablecoin-defs';
import { type UseQueryResult, useQuery } from '@suite-common/react-query';

import { earnStablecoinApiQueryKeys } from '../queryKeys';

interface GetVaultByAddressProps {
    enabled?: boolean;
    /** vault (share token) contract address — the vault's own on-chain identity */
    outputToken: string | undefined;
    /** scopes the lookup to one network, as the same address can exist on several of them */
    network?: YieldDtoV2['network'];
}

export function useGetVaultByAddress({
    enabled,
    outputToken,
    network,
}: GetVaultByAddressProps): UseQueryResult<YieldDtoV2Output | null, Error> {
    return useQuery({
        ...earnStablecoinApiQueryKeys.yieldOpportunitiesByAddress(outputToken, network),
        enabled: Boolean(enabled && outputToken),
    });
}
