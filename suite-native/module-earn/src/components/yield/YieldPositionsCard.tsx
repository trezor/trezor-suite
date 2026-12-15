import { useSelector } from 'react-redux';

import { type DeviceRootState, selectIsPortfolioTrackerDevice } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { TokenMetadataProvider } from '@suite-common/token';
import {
    type EarnListRootState,
    selectYieldClaimListItems,
    selectYieldListItems,
    useYieldClaimRewardsWithFiat,
    useYieldOpportunities,
} from '@suite-common/wallet-core';
import {
    Box,
    Card,
    HStack,
    PressableOpacity,
    Text,
    VStack,
    useBottomSheetModal,
} from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';

import { YieldClaimRewardsSummaryCard } from './YieldClaimRewardsSummaryCard';
import { YieldPositionsBottomSheet } from './YieldPositionsBottomSheet';
import { YieldPositionsIcons } from './YieldPositionsIcons';
import { yieldPositionsToTokenMetadataSources } from '../../utils/yield/yieldPositionsToTokenMetadataSources';

type YieldPositionsCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const YieldPositionsCard = ({ deviceKey }: YieldPositionsCardProps) => {
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, deviceKey),
    );

    const { yieldOpportunities } = useYieldOpportunities();
    const { claimRewardsWithFiat, isClaimLoading } = useYieldClaimRewardsWithFiat(deviceKey);

    const positions = useSelector((state: EarnListRootState) =>
        selectYieldListItems(state, yieldOpportunities, deviceKey),
    );

    const claimItems = useSelector((state: EarnListRootState) =>
        selectYieldClaimListItems(state, claimRewardsWithFiat, deviceKey),
    );

    const {
        bottomSheetRef: yieldPositionsSheetRef,
        openModal: openYieldPositionsSheet,
        closeModal: closeYieldPositionsSheet,
    } = useBottomSheetModal();

    const isPositionsVisible = positions.length > 0;
    const isClaimRewardsVisible =
        isPortfolioTrackerDevice || claimItems.length > 0 || isClaimLoading;

    if (!isPositionsVisible && !isClaimRewardsVisible) return null;

    const content = (
        <>
            <Card noPadding borderColor="borderNeutral">
                <VStack spacing={0}>
                    {isPositionsVisible && (
                        <PressableOpacity onPress={openYieldPositionsSheet}>
                            <HStack padding="sp16" justifyContent="space-between">
                                <Text variant="body-md">
                                    <Translation id="earn.earnScreen.depositsCard.defiYieldPositions" />
                                </Text>

                                <HStack spacing="sp12" alignItems="center">
                                    <Box flexDirection="row" alignItems="center">
                                        <YieldPositionsIcons deviceKey={deviceKey} />
                                    </Box>

                                    <Icon
                                        name="caretRight"
                                        size="mediumLarge"
                                        color="contentSecondary"
                                    />
                                </HStack>
                            </HStack>
                        </PressableOpacity>
                    )}

                    {isClaimRewardsVisible && (
                        <YieldClaimRewardsSummaryCard deviceKey={deviceKey} />
                    )}
                </VStack>
            </Card>

            <YieldPositionsBottomSheet
                ref={yieldPositionsSheetRef}
                positions={positions}
                onClose={closeYieldPositionsSheet}
            />
        </>
    );

    return (
        <TokenMetadataProvider sources={yieldPositionsToTokenMetadataSources(positions)}>
            {content}
        </TokenMetadataProvider>
    );
};
