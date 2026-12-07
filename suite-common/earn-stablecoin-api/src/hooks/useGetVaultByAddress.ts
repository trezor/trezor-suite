import { type YieldDtoV2, type YieldDtoV2Output } from '@suite-common/earn-stablecoin-defs';
import { type UseQueryResult, useQuery } from '@suite-common/react-query';

import { earnStablecoinApiQueryKeys } from '../queryKeys';
import { getYields } from '../services';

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
        enabled: Boolean(enabled && outputToken),
        ...earnStablecoinApiQueryKeys.yieldOpportunitiesByAddress(outputToken, network),
        async queryFn({ queryKey: [, , token, vaultNetwork], signal }) {
            const { items } = await getYields({
                params: {
                    offset: 0,
                    limit: 1,
                    outputTokens: [token!],
                    network: vaultNetwork,
                },
                signal,
            });

            return items?.[0] ?? null;
        },
    });
}
