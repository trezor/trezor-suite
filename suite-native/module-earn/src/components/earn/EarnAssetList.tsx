import { useNavigation } from '@react-navigation/native';

import { type EarnAsset } from '@suite-common/earn';
import { Box, BoxSkeleton, HStack, Text, VStack } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import {
    type EarnStackParamList,
    EarnStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';

import { EarnAssetTile } from './EarnAssetTile';
import { EarnOpportunitySheets } from './EarnOpportunitySheets';
import { EarnPromoDisabledBanner } from './EarnPromoDisabledBanner';
import { useEarnOpportunityNavigation } from '../../hooks/earn/useEarnOpportunityNavigation';
import { useEarnScreenAssets } from '../../hooks/earn/useEarnScreenAssets';
import { YieldLoadErrorAlert } from '../yield/YieldLoadErrorAlert';

const TILES_PER_ROW = 2;
const TILE_SKELETON_HEIGHT = 168;

const toRows = <T,>(items: readonly T[]): T[][] =>
    Array.from({ length: Math.ceil(items.length / TILES_PER_ROW) }, (_, index) =>
        items.slice(index * TILES_PER_ROW, (index + 1) * TILES_PER_ROW),
    );

export const EarnAssetList = () => {
    const navigation =
        useNavigation<StackNavigationProps<EarnStackParamList, EarnStackRoutes.Earn>>();
    const {
        assets,
        isYieldLoading,
        isYieldError,
        refetchYield,
        isStakingDisabled,
        isYieldDisabled,
    } = useEarnScreenAssets();
    const { openOpportunity, stakingNavigation, yieldNavigation } = useEarnOpportunityNavigation();

    const onAssetPress = (asset: EarnAsset) => {
        if (asset.opportunities.length > 1) {
            navigation.navigate(EarnStackRoutes.EarnAsset, { assetKey: asset.key });
        } else {
            openOpportunity(asset.bestOpportunity);
        }
    };

    return (
        <>
            <VStack spacing="sp16">
                <VStack spacing="sp4">
                    <Text variant="headline-sm">
                        <Translation id="earn.earnScreen.otherOpportunities" />
                    </Text>
                    <Text color="contentSecondary">
                        <Translation id="earn.earnScreen.assets.subtitle" />
                    </Text>
                </VStack>

                {isStakingDisabled && <EarnPromoDisabledBanner type="staking" />}
                {isYieldDisabled && <EarnPromoDisabledBanner type="yield" />}
                {isYieldError && <YieldLoadErrorAlert onRetry={refetchYield} />}

                {toRows(assets).map(row => (
                    <HStack key={row.map(({ key }) => key).join()} spacing="sp12">
                        {row.map(asset => (
                            <EarnAssetTile key={asset.key} asset={asset} onPress={onAssetPress} />
                        ))}
                        {row.length < TILES_PER_ROW && <Box flex={1} />}
                    </HStack>
                ))}

                {isYieldLoading && (
                    <HStack spacing="sp12">
                        <Box flex={1}>
                            <BoxSkeleton width="100%" height={TILE_SKELETON_HEIGHT} />
                        </Box>
                        <Box flex={1}>
                            <BoxSkeleton width="100%" height={TILE_SKELETON_HEIGHT} />
                        </Box>
                    </HStack>
                )}

                <HStack alignItems="center" justifyContent="center" spacing="sp8">
                    <Icon name="info" size="medium" color="contentSecondary" />
                    <Text variant="body-sm" color="contentSecondary">
                        <Translation id="earn.earnScreen.assets.operatedByProviders" />
                    </Text>
                </HStack>
            </VStack>

            <EarnOpportunitySheets
                stakingNavigation={stakingNavigation}
                yieldNavigation={yieldNavigation}
            />
        </>
    );
};
