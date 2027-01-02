import { useCallback } from 'react';
import { useStore } from 'react-redux';

import { type StakingNavigateFrom } from '@suite-common/analytics';
import {
    type StakingRootState,
    selectStakingAnalyticsNavigateFrom,
} from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';

export const useStakingNavigateAnalytics = () => {
    const { analytics } = useServices(injectNativeAnalytics);
    const store = useStore<StakingRootState>();

    return useCallback(
        (account: Account, from?: StakingNavigateFrom) => {
            analytics.report({
                type: events.stakingNavigateEvent.name,
                payload: {
                    action: 'navigate',
                    from: from ?? selectStakingAnalyticsNavigateFrom(store.getState(), account),
                    networkSymbol: account.symbol,
                },
            });
        },
        [analytics, store],
    );
};
