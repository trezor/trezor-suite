import { type StakingPositionEntry } from '@suite-common/earn-staking';
import { TokenMetadataProvider } from '@suite-common/token';
import { type YieldListItem } from '@suite-common/wallet-core';
import {
    Box,
    Card,
    HStack,
    PressableOpacity,
    Text,
    useBottomSheetModal,
} from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';

import { EarnPositionsBottomSheet } from './EarnPositionsBottomSheet';
import { yieldPositionsToTokenMetadataSources } from '../../utils/yield/yieldPositionsToTokenMetadataSources';
import { StakingPositionsIcons } from '../staking/StakingPositionsIcons';
import { YieldPositionsIcons } from '../yield/YieldPositionsIcons';

type EarnPositionsCardProps = {
    stakingEntries: readonly StakingPositionEntry[];
    yieldItems: readonly YieldListItem[];
};

export const EarnPositionsCard = ({ stakingEntries, yieldItems }: EarnPositionsCardProps) => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();

    if (stakingEntries.length === 0 && yieldItems.length === 0) return null;

    return (
        <TokenMetadataProvider sources={yieldPositionsToTokenMetadataSources(yieldItems)}>
            <PressableOpacity onPress={openModal} testID="@earn/positions-card">
                <Card borderColor="borderNeutral">
                    <HStack justifyContent="space-between">
                        <Text variant="body-md">
                            <Translation id="earn.earnScreen.depositsCard.positions" />
                        </Text>

                        <HStack spacing="sp12" alignItems="center">
                            <Box flexDirection="row" alignItems="center">
                                {stakingEntries.length > 0 && <StakingPositionsIcons />}
                                {yieldItems.length > 0 && <YieldPositionsIcons />}
                            </Box>

                            <Icon name="caretRight" size="mediumLarge" color="contentSecondary" />
                        </HStack>
                    </HStack>
                </Card>
            </PressableOpacity>

            <EarnPositionsBottomSheet
                ref={bottomSheetRef}
                stakingEntries={stakingEntries}
                yieldItems={yieldItems}
                onClose={closeModal}
            />
        </TokenMetadataProvider>
    );
};
