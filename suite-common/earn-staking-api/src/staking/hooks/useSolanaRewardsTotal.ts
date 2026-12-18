import { type ResponseError, type ResponseValidationError } from '@suite-common/http-client';
import { type UseQueryOptions, commonQueryKeys, useQuery } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';

import { getSolanaRewardsTotal } from '../services';

/** The query's own key and fetch are the hook's; a caller tunes the rest, as when it is needed. */
export type SolanaRewardsTotalQueryOptions = Omit<
    UseQueryOptions<string, ResponseError | ResponseValidationError, string>,
    'queryKey' | 'queryFn'
>;

export function useSolanaRewardsTotal(
    account: Pick<Account, 'symbol' | 'descriptor'>,
    queryOptions?: SolanaRewardsTotalQueryOptions,
) {
    return useQuery({
        ...queryOptions,
        enabled: account.symbol === 'sol' && (queryOptions?.enabled ?? true),
        queryKey: commonQueryKeys.solanaRewardsTotal(account.symbol, account.descriptor),
        queryFn: async () => {
            const { total } = await getSolanaRewardsTotal({
                routeParams: { address: account.descriptor },
            });

            return total;
        },
        staleTime: 1000 * 60 * 60, // 1 hour
    });
}

export type SolanaRewardsTotalQueryResult = ReturnType<typeof useSolanaRewardsTotal>;
