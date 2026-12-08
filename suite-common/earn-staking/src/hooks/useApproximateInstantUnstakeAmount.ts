import { useQuery } from '@suite-common/react-query';
import type { Account } from '@suite-common/wallet-types';
import { isPositiveBalance } from '@suite-common/wallet-utils';

import { earnStakingQueryKeys } from '../queryKeys';

type UseApproximateInstantUnstakeAmountParams = {
    account: Account | null;
    amount: string | undefined;
    source?: string;
};

export const useApproximateInstantUnstakeAmount = ({
    account,
    amount,
    source,
}: UseApproximateInstantUnstakeAmountParams) => {
    const { data, isSuccess, fetchStatus } = useQuery(
        earnStakingQueryKeys.approximateInstantUnstakeAmount(
            account?.descriptor,
            account?.symbol,
            amount,
            source,
        ),
    );

    return isSuccess && fetchStatus === 'idle' && data && isPositiveBalance(data) ? data : null;
};
