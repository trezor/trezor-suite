import { type RouteProp, useRoute } from '@react-navigation/native';

import { BannerInline, BoxSkeleton, Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type EarnStackParamList,
    type EarnStackRoutes,
    Screen,
    ScreenHeader,
} from '@suite-native/navigation';

import { EarnOpportunityCard } from '../../components/earn/EarnOpportunityCard';
import { EarnOpportunitySheets } from '../../components/earn/EarnOpportunitySheets';
import { EarnPortfolioTrackerGuard } from '../../components/earn/EarnPortfolioTrackerGuard';
import { useEarnOpportunityNavigation } from '../../hooks/earn/useEarnOpportunityNavigation';
import { useEarnScreenAssets } from '../../hooks/earn/useEarnScreenAssets';

const CARD_SKELETON_HEIGHT = 160;

const EarnAssetScreenContent = () => {
    const { assetKey } =
        useRoute<RouteProp<EarnStackParamList, EarnStackRoutes.EarnAsset>>().params;
    const { assets, isYieldLoading } = useEarnScreenAssets();
    const { openOpportunity, stakingNavigation, yieldNavigation } = useEarnOpportunityNavigation();
    const asset = assets.find(({ key }) => key === assetKey);

    return (
        <Screen header={<ScreenHeader title={asset?.name} />}>
            {asset === undefined ? (
                <>
                    {isYieldLoading ? (
                        <BoxSkeleton width="100%" height={CARD_SKELETON_HEIGHT} />
                    ) : (
                        <BannerInline
                            intent="info"
                            title={<Translation id="earn.earnScreen.assetScreen.noOpportunity" />}
                        />
                    )}
                </>
            ) : (
                <VStack spacing="sp16">
                    <Text color="contentSecondary">
                        <Translation
                            id="earn.earnScreen.assetScreen.title"
                            values={{ symbol: asset.symbol }}
                        />
                    </Text>
                    {asset.opportunities.map(opportunity => (
                        <EarnOpportunityCard
                            key={opportunity.id}
                            asset={asset}
                            opportunity={opportunity}
                            onPress={openOpportunity}
                        />
                    ))}
                    <Text variant="body-sm" color="contentSecondary">
                        <Translation id="earn.earnScreen.assetScreen.ratesVariable" />
                    </Text>
                </VStack>
            )}

            <EarnOpportunitySheets
                stakingNavigation={stakingNavigation}
                yieldNavigation={yieldNavigation}
            />
        </Screen>
    );
};

export const EarnAssetScreen = () => (
    <EarnPortfolioTrackerGuard>
        <EarnAssetScreenContent />
    </EarnPortfolioTrackerGuard>
);
