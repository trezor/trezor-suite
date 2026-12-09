import { type ResponseError, type ResponseValidationError } from '@suite-common/http-client';
import { type UseQueryOptions, useQuery } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';

import { earnStakingApiQueryKeys } from '../queryKeys';

type SolanaRewardsTotalQueryOptions = Omit<
    UseQueryOptions<
        string,
        ResponseError | ResponseValidationError,
        string,
        ReturnType<typeof earnStakingApiQueryKeys.solanaRewardsTotal>['queryKey']
    >,
    'queryKey' | 'queryFn' | 'enabled'
>;

export function useSolanaRewardsTotal(
    account: Pick<Account, 'symbol' | 'descriptor'>,
    queryOptions?: SolanaRewardsTotalQueryOptions,
) {
    return useQuery({
        ...earnStakingApiQueryKeys.solanaRewardsTotal(account.symbol, account.descriptor),
        ...queryOptions,
        enabled: account.symbol === 'sol',
    });
}

export type SolanaRewardsTotalQueryResult = ReturnType<typeof useSolanaRewardsTotal>;
