import { type ResponseError, type ResponseValidationError } from '@suite-common/http-client';
import { type UseQueryOptions, useQuery } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';

import { type EthValidatorsQueue } from '../../api/types';
import { earnStakingApiQueryKeys } from '../queryKeys';
import { getEthereumValidatorsQueue } from '../services';

interface UseEthereumValidatorsQueueProps {
    account: Account | null;
    timestamp?: number;
}

export function useEthereumValidatorsQueue(
    { account, timestamp }: UseEthereumValidatorsQueueProps,
    {
        enabled = Boolean(account),
        ...restQueryOptions
    }: Omit<
        UseQueryOptions<
            EthValidatorsQueue,
            ResponseError | ResponseValidationError,
            EthValidatorsQueue,
            ReturnType<typeof earnStakingApiQueryKeys.validatorsQueue>['queryKey']
        >,
        'queryKey'
    > = {},
) {
    return useQuery({
        staleTime: 60 * 1000, // 1 minute
        ...restQueryOptions,
        enabled,
        ...earnStakingApiQueryKeys.validatorsQueue(account?.key, timestamp),
        queryFn: ({ queryKey: [, , , queueTimestamp] }) =>
            getEthereumValidatorsQueue({ params: { timestamp: queueTimestamp } }),
    });
}
