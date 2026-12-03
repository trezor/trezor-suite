import {
    type UseQueryResult,
    commonQueryKeys,
    skipToken,
    useQuery,
} from '@suite-common/react-query';
import type { NetworkSymbol } from '@suite-common/wallet-config';

import { fetchAccountBalanceHistory } from '../services/fetchAccountBalanceHistory';
import { type BalanceMovement, getBalanceMovements } from '../utils/getBalanceMovements';
import { groupBalanceMovements } from '../utils/groupBalanceMovements';

const ACCOUNT_BALANCE_HISTORY_STALE_TIME_MS = 5 * 60 * 1000;
/** Groups end up more than 1/30 of the interval apart, so there are at most about 30. */
const MAX_MARKER_COUNT = 30;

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
}: UseAccountBalanceHistoryQueryParams): UseQueryResult<BalanceMovement[]> =>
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

                      // `from` and `to` are in the query key, so grouping runs once per fetch.
                      const maxGap = ((to - from) * 1000) / MAX_MARKER_COUNT;

                      return groupBalanceMovements(getBalanceMovements(histories.flat()), maxGap);
                  }
                : skipToken,
        staleTime: ACCOUNT_BALANCE_HISTORY_STALE_TIME_MS,
    });
