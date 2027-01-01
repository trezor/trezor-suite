import { useSelector } from 'react-redux';

import { type EarnOpportunity } from '@suite-common/earn';
import {
    type EarnListRootState,
    selectYieldPromoListItems,
    useYieldOpportunities,
} from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { useServices } from '@trezor/dependency-injection';

import { useStakingPromoNavigation } from '../staking/useStakingPromoNavigation';
import { useYieldPromoNavigation } from '../yield/useYieldPromoNavigation';

export type EarnOpportunityNavigation = ReturnType<typeof useEarnOpportunityNavigation>;

/** Opens any opportunity; `EarnOpportunitySheets` has to be rendered with what this returns. */
export const useEarnOpportunityNavigation = () => {
    const { analytics } = useServices(injectNativeAnalytics);
    const stakingNavigation = useStakingPromoNavigation();
    const yieldNavigation = useYieldPromoNavigation();
    const { yieldOpportunities } = useYieldOpportunities();
    const yieldItems = useSelector((state: EarnListRootState) =>
        selectYieldPromoListItems(state, yieldOpportunities),
    );

    const openOpportunity = (opportunity: EarnOpportunity) => {
        if (opportunity.kind === 'staking') {
            const { networkSymbol } = opportunity;

            analytics.report({
                type: events.earnTilePressedEvent.name,
                payload: { id: networkSymbol, asset: networkSymbol, type: 'staking' },
            });
            stakingNavigation.onPromoItemPress(networkSymbol);

            return;
        }

        const yieldItem = yieldItems.find(({ yieldId }) => yieldId === opportunity.id);

        if (yieldItem === undefined) return;

        analytics.report({
            type: events.earnTilePressedEvent.name,
            payload: {
                id: yieldItem.yieldId,
                asset: yieldItem.tokenSymbol.toLowerCase(),
                type: 'yield',
            },
        });
        yieldNavigation.onPromoItemPress(yieldItem);
    };

    return { openOpportunity, stakingNavigation, yieldNavigation };
};
