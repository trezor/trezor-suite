import { useEffect } from 'react';

import { syncStakingPositionsThunk } from '@suite-common/earn-staking';
import { SILENT_QUERY_META, commonQueryKeys, skipToken, useQuery } from '@suite-common/react-query';
import {
    type LidoWithdrawalQueue,
    type LidoWithdrawals,
    fetchLidoClaims,
    fetchLidoWithdrawalRequests,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import {
    LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
    getLidoDeployment,
} from '@trezor/network-ethereum-suite-common';
import { injectDispatch } from '@trezor/redux-utils';

const EMPTY_QUEUE: LidoWithdrawalQueue = { pendingRequests: [], finalizedRequests: [] };
const EMPTY_CLAIMS: LidoWithdrawals['claimableRequests'] = [];

export type LidoWithdrawalRequests = LidoWithdrawals & {
    // The queue or the claim details have not loaded yet.
    isUnknown: boolean;
    isError: boolean;
    refetch: () => void;
};

/** The queue status and the claim details are read separately so pending NFTs stay visible. */
export const useLidoWithdrawalRequests = (account: Account): LidoWithdrawalRequests => {
    const { dispatch } = useServices(injectDispatch);
    const deployment = getLidoDeployment(account.symbol);
    const { key } = account;

    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- The account key identifies the account and network.
    const queue = useQuery({
        meta: SILENT_QUERY_META,
        queryKey: commonQueryKeys.lidoWithdrawalRequests(key),
        queryFn:
            deployment === null
                ? skipToken
                : () => fetchLidoWithdrawalRequests({ account, deployment }),
        refetchInterval: LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
    });
    const { pendingRequests, finalizedRequests } = queue.data ?? EMPTY_QUEUE;
    const hasFinalizedRequests = finalizedRequests.length > 0;

    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- The account key identifies the account and network.
    const claims = useQuery({
        meta: SILENT_QUERY_META,
        queryKey: commonQueryKeys.lidoWithdrawalClaims(key, finalizedRequests),
        queryFn:
            deployment === null || !hasFinalizedRequests
                ? skipToken
                : () => fetchLidoClaims({ account, deployment, requests: finalizedRequests }),
        refetchInterval: LIDO_WITHDRAWAL_REFRESH_INTERVAL_MS,
    });

    // The queue finalizes a request without touching the account, so nothing else tells the
    // position, which holds the same withdrawals for the screens that do not read the queue.
    useEffect(() => {
        dispatch(syncStakingPositionsThunk({ accountKey: key }));
    }, [dispatch, key, queue.data, claims.data]);

    return {
        pendingRequests,
        claimableRequests: claims.data ?? EMPTY_CLAIMS,
        isUnknown: queue.data === undefined || (hasFinalizedRequests && claims.data === undefined),
        isError: queue.isError || claims.isError,
        refetch: () => {
            if (deployment !== null) void queue.refetch();
            if (hasFinalizedRequests) void claims.refetch();
        },
    };
};
