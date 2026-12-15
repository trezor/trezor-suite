import { useSelector } from 'react-redux';

import {
    type StakingDeviceRootState,
    selectDeviceStakingPositionEntries,
} from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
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

import { StakingPositionsBottomSheet } from './StakingPositionsBottomSheet';
import { StakingPositionsIcons } from './StakingPositionsIcons';

type StakingPositionsCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const StakingPositionsCard = ({ deviceKey }: StakingPositionsCardProps) => {
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();

    const positionEntries = useSelector((state: StakingDeviceRootState) =>
        selectDeviceStakingPositionEntries(state, deviceKey),
    );

    if (positionEntries.length === 0) return null;

    return (
        <>
            <PressableOpacity onPress={openModal} testID="@earn/staking-card">
                <Card borderColor="borderNeutral">
                    <VStack spacing="sp16">
                        <HStack justifyContent="space-between">
                            <Text variant="body-md">
                                <Translation id="earn.earnScreen.depositsCard.stakingPositions" />
                            </Text>

                            <HStack spacing="sp12" alignItems="center">
                                <Box flexDirection="row" alignItems="center">
                                    <StakingPositionsIcons deviceKey={deviceKey} />
                                </Box>

                                <Icon
                                    name="caretRight"
                                    size="mediumLarge"
                                    color="contentSecondary"
                                />
                            </HStack>
                        </HStack>
                    </VStack>
                </Card>
            </PressableOpacity>

            <StakingPositionsBottomSheet
                ref={bottomSheetRef}
                positionEntries={positionEntries}
                onClose={closeModal}
            />
        </>
    );
};
