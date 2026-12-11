import { commonQueryKeys, skipToken, useQuery } from '@suite-common/react-query';
import {
    LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
    type LidoWithdrawalQueueState,
    fetchLidoWithdrawalQueueState,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { getLidoDeployment } from '@trezor/network-ethereum-suite-common';

/**
 * Whether Lido has paused its withdrawal queue or runs it in bunker mode. Null while it is not
 * read: nothing is held back then, and the chain refuses a request the queue does not take.
 */
export const useLidoWithdrawalQueueState = (account: Account): LidoWithdrawalQueueState | null => {
    const deployment = getLidoDeployment(account.symbol);

    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- The account key identifies the account and network.
    const { data } = useQuery({
        queryKey: commonQueryKeys.lidoWithdrawalQueueState(account.key),
        queryFn:
            deployment === null
                ? skipToken
                : () => fetchLidoWithdrawalQueueState({ account, deployment }),
        refetchInterval: LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
    });

    return data ?? null;
};
