import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type StakingNavigateFrom } from '@suite-common/analytics';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const useReportStakingNavigation = () => {
    const { analytics } = useServices(injectDesktopAnalytics);

    return (
        from: StakingNavigateFrom,
        networkSymbol: NetworkSymbol,
        action: 'navigate' | 'cancel' = 'navigate',
    ) =>
        analytics.report({
            type: events.stakingNavigateEvent.name,
            payload: { action, from, networkSymbol },
        });
};
