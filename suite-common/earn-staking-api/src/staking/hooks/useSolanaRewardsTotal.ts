import { type ResponseError, type ResponseValidationError } from '@suite-common/http-client';
import { queryKeys } from '@suite-common/query-keys';
import { type UseQueryOptions, useQuery } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';

import { getSolanaRewardsTotal } from '../services';

type SolanaRewardsTotalQueryOptions = Omit<
    UseQueryOptions<
        string,
        ResponseError | ResponseValidationError,
        string,
        ReturnType<typeof queryKeys.earnStaking.solanaRewardsTotal>['queryKey']
    >,
    'queryKey' | 'queryFn'
>;

export function useSolanaRewardsTotal(
    account: Pick<Account, 'symbol' | 'descriptor'>,
    queryOptions?: SolanaRewardsTotalQueryOptions,
) {
    return useQuery({
        ...queryOptions,
        ...queryKeys.earnStaking.solanaRewardsTotal(account.symbol, account.descriptor),
        queryFn: async ({ queryKey: [, , , descriptor] }) => {
            const { total } = await getSolanaRewardsTotal({ routeParams: { address: descriptor } });

            return total;
        },
        enabled: account.symbol === 'sol',
        staleTime: 1000 * 60 * 60, // 1 hour
    });
}

export type SolanaRewardsTotalQueryResult = ReturnType<typeof useSolanaRewardsTotal>;
