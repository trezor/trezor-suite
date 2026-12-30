import { useSelector } from 'react-redux';

import { selectIsPortfolioTrackerDevice } from '@suite-common/device';
import {
    type EarnListRootState,
    selectYieldClaimListItems,
    useYieldClaimRewardsWithFiat,
} from '@suite-common/wallet-core';
import { Box, Card } from '@suite-native/atoms';

import { YieldClaimRewardsErrorBanner } from '../yield/YieldClaimRewardsErrorBanner';
import { YieldClaimRewardsSummaryCard } from '../yield/YieldClaimRewardsSummaryCard';

type EarnBonusRewardsCardProps = {
    hasYieldPositions: boolean;
};

export const EarnBonusRewardsCard = ({ hasYieldPositions }: EarnBonusRewardsCardProps) => {
    const isPortfolioTrackerDevice = useSelector(selectIsPortfolioTrackerDevice);

    const { claimRewardsWithFiat, isClaimLoading, isClaimLoadingError, refetchClaimRewards } =
        useYieldClaimRewardsWithFiat();

    const claimItems = useSelector((state: EarnListRootState) =>
        selectYieldClaimListItems(state, claimRewardsWithFiat),
    );

    const isClaimRewardsVisible =
        isPortfolioTrackerDevice || claimItems.length > 0 || isClaimLoading;

    if (!hasYieldPositions && !isClaimRewardsVisible) return null;

    if (isClaimLoadingError) {
        return (
            <Card noPadding borderColor="borderNeutral">
                <Box padding="sp16">
                    <YieldClaimRewardsErrorBanner onRetry={() => refetchClaimRewards()} />
                </Box>
            </Card>
        );
    }

    if (!isClaimRewardsVisible) return null;

    return (
        <Card noPadding borderColor="borderNeutral">
            <YieldClaimRewardsSummaryCard />
        </Card>
    );
};
