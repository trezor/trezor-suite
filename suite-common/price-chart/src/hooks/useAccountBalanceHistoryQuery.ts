import {
    type UseQueryResult,
    commonQueryKeys,
    skipToken,
    useQuery,
} from '@suite-common/react-query';
import type { NetworkSymbol } from '@suite-common/wallet-config';
import type { AccountBalanceHistory } from '@trezor/blockchain-link-types';

import { fetchAccountBalanceHistory } from '../services/fetchAccountBalanceHistory';

const ACCOUNT_BALANCE_HISTORY_STALE_TIME_MS = 5 * 60 * 1000;

export type UseAccountBalanceHistoryQueryParams = {
    symbol: NetworkSymbol;
    descriptors: readonly string[];
    /** Unix seconds; the query waits until both bounds are known. */
    from: number | undefined;
    to: number | undefined;
};

export const useAccountBalanceHistoryQuery = ({
    symbol,
    descriptors,
    from,
    to,
}: UseAccountBalanceHistoryQueryParams): UseQueryResult<AccountBalanceHistory[]> =>
    useQuery({
        queryKey: commonQueryKeys.accountBalanceHistory(symbol, descriptors, from, to),
        queryFn:
            descriptors.length > 0 && from !== undefined && to !== undefined
                ? async ({ signal }) => {
                      const histories = await Promise.all(
                          descriptors.map(descriptor =>
                              fetchAccountBalanceHistory({ symbol, descriptor, from, to }, signal),
                          ),
                      );

                      return histories.flat();
                  }
                : skipToken,
        staleTime: ACCOUNT_BALANCE_HISTORY_STALE_TIME_MS,
    });
