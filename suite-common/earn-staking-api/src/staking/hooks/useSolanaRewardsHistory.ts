import { useCallback, useEffect } from 'react';

import { captureException, withScope } from '@sentry/core';

import { keepPreviousData, useQuery } from '@suite-common/react-query';
import { type Account } from '@suite-common/wallet-types';

import { type SolRewardsHistory } from '../../api/types';
import { earnStakingWorkerBaseUrl } from '../../context';
import { earnStakingApiQueryKeys } from '../queryKeys';
import { getSolanaRewardsHistory } from '../services';
import {
    type SolanaRewardsSyncStatus,
    areSolanaRewardsNotAvailableYet,
    getSolanaRewardsSyncStatus,
} from '../utils';

// The query refetches periodically and on every screen visit, so one affected account
// would keep producing identical Sentry events — report it only once per app session.
const reportedAccountDescriptors = new Set<string>();

async function reportSolanaRewardsOutOfSync(account: Account, syncStatus: SolanaRewardsSyncStatus) {
    if (reportedAccountDescriptors.has(account.descriptor)) {
        return;
    }
    reportedAccountDescriptors.add(account.descriptor);

    const baseUrl = await earnStakingWorkerBaseUrl.get();

    withScope(scope => {
        scope.setTag('error.code', 'solana_rewards_history_out_of_sync');
        scope.setTag('error.source', baseUrl);
        scope.setTag('error.network', account.networkType);
        scope.setTag('error.service', 'rewards_history');
        scope.setExtras({
            activeEpoch: syncStatus.activeEpoch,
            latestRewardEpoch: syncStatus.latestRewardEpoch,
            epochsSinceLatestReward: syncStatus.epochsSinceLatestReward,
            hoursSinceLatestReward: syncStatus.hoursSinceLatestReward,
            oldestActiveStakeActivationEpoch: syncStatus.oldestActiveStakeActivationEpoch,
        });
        captureException(
            new Error(
                'Solana rewards history is out of sync with the current active epoch. Everstake API might return stale data.',
            ),
        );
    });
}

interface UseSolanaRewardsProps {
    limit: number;
    offset: number;
}

export function useSolanaRewardsHistory(
    account: Account,
    { limit, offset }: UseSolanaRewardsProps,
) {
    // The flags follow the current account rather than the one the response was fetched for.
    const selectRewardsHistory = useCallback(
        ({ rewards, totalCount }: SolRewardsHistory) => {
            const syncStatus = getSolanaRewardsSyncStatus(account, rewards);

            return {
                rewards,
                totalCount,
                notAvailableYet: offset === 0 && areSolanaRewardsNotAvailableYet(account, rewards),
                outOfSync: offset === 0 && syncStatus.isOutOfSync,
                syncStatus,
            };
        },
        [account, offset],
    );

    const rewardsHistory = useQuery({
        enabled: account.symbol === 'sol',
        queryKey: earnStakingApiQueryKeys.solanaRewards(
            account.symbol,
            account.descriptor,
            offset,
            limit,
        ).queryKey,
        queryFn: () =>
            getSolanaRewardsHistory({
                routeParams: { address: account.descriptor },
                params: { limit, offset },
            }),
        select: selectRewardsHistory,
        placeholderData: keepPreviousData,
        staleTime: 1000 * 60 * 60, // 1 hour
    });

    const { data, isPlaceholderData } = rewardsHistory;
    useEffect(() => {
        // Placeholder rewards belong to the previously shown account.
        if (data?.outOfSync && !isPlaceholderData) {
            reportSolanaRewardsOutOfSync(account, data.syncStatus);
        }
    }, [account, data, isPlaceholderData]);

    return rewardsHistory;
}

export type SolanaRewardsHistory = ReturnType<typeof useSolanaRewardsHistory>;
