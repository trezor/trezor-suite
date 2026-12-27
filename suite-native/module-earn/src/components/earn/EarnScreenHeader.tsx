import { useSelector } from 'react-redux';

import {
    type StakingDeviceRootState,
    selectDeviceStakingEntryByWarning,
    selectDeviceStakingPositionEntries,
    selectOutdatedStakingProviderExtent,
} from '@suite-common/earn-staking';
import {
    type EarnListRootState,
    selectYieldClaimListItems,
    selectYieldListItems,
    useYieldClaimRewardsWithFiat,
    useYieldOpportunities,
} from '@suite-common/wallet-core';
import { VStack } from '@suite-native/atoms';
import { CardanoOutdatedStakingBanner } from '@suite-native/earn';
import { returnStableArrayIfEmpty } from '@trezor/redux-utils';

import { EarnBalanceCard } from './EarnBalanceCard';
import { useMessageSystemEarnDashboard } from '../../hooks/earn/useMessageSystemEarnDashboard';
import { useReportEarnDashboardReadyEvent } from '../../hooks/earn/useReportEarnDashboardReadyEvent';
import { StakingPositionsCard } from '../staking/StakingPositionsCard';
import { YieldPositionsCard } from '../yield/YieldPositionsCard';

const EMPTY_ARRAY = returnStableArrayIfEmpty<never>([]);

export const EarnScreenHeader = () => {
    const { isDisabled: isStakingDisabled } = useMessageSystemEarnDashboard('staking');
    const { isDisabled: isYieldDisabled } = useMessageSystemEarnDashboard('yield');

    const {
        yieldOpportunities,
        isLoading: isYieldOpportunitiesLoading,
        isError: isYieldOpportunitiesError,
    } = useYieldOpportunities();

    const stakingPositionEntries = useSelector((state: StakingDeviceRootState) =>
        isStakingDisabled ? EMPTY_ARRAY : selectDeviceStakingPositionEntries(state),
    );

    const yieldPositions = useSelector((state: EarnListRootState) =>
        !isYieldDisabled ? selectYieldListItems(state, yieldOpportunities) : EMPTY_ARRAY,
    );

    const { claimRewardsWithFiat, isClaimLoading, isClaimError } = useYieldClaimRewardsWithFiat();

    const claimItems = useSelector((state: EarnListRootState) =>
        selectYieldClaimListItems(state, claimRewardsWithFiat),
    );

    const outdatedProviderExtent = useSelector((state: StakingDeviceRootState) => {
        if (isStakingDisabled) return 'none';

        const entry = selectDeviceStakingEntryByWarning(state, 'outdated-provider');

        return entry
            ? selectOutdatedStakingProviderExtent(state, entry.descriptor.networkSymbol)
            : 'none';
    });

    const hasEarnPositions = stakingPositionEntries.length > 0 || yieldPositions.length > 0;
    const hasClaimItems = claimItems.length > 0;

    useReportEarnDashboardReadyEvent({
        yieldOpportunities,
        isLoading: !isYieldDisabled && (isYieldOpportunitiesLoading || isClaimLoading),
        isError: !isYieldDisabled && (isYieldOpportunitiesError || isClaimError),
        yieldPositionsCount: yieldPositions.length,
        stakingPositionsCount: stakingPositionEntries.length,
        claimItemsCount: isYieldDisabled ? 0 : claimItems.length,
        isStakingDisabled,
        isYieldDisabled,
    });

    if (!hasEarnPositions && !hasClaimItems) return null;

    return (
        <VStack spacing="sp24">
            {outdatedProviderExtent !== 'none' && (
                <CardanoOutdatedStakingBanner isPartial={outdatedProviderExtent === 'some'} />
            )}

            <VStack spacing="sp12">
                <EarnBalanceCard />
                <StakingPositionsCard />
                <YieldPositionsCard />
            </VStack>
        </VStack>
    );
};
