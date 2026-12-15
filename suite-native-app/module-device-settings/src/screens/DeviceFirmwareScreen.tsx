import React, { useCallback } from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsDeviceBackupRequired,
    selectIsFirmwareUpgradable,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { useAlert } from '@suite-native/alerts';
import { Button, VStack, useBottomSheetModal } from '@suite-native/atoms';
import {
    ConfirmBottomSheet,
    FirmwareLanguageCard,
    FirmwareVersionCard,
    selectIsFirmwareUpdateFeatureEnabled,
} from '@suite-native/firmware';
import { Translation } from '@suite-native/intl';
import {
    DeviceOnboardingStackRoutes,
    type DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    DynamicScreenHeader,
    type RootStackParamList,
    RootStackRoutes,
    Screen,
    type StackToStackCompositeScreenProps,
} from '@suite-native/navigation';
import { useNavigateToCheckBackup } from '@suite-native-app/module-check-backup';

import { useFirmwareLanguage } from '../hooks/useFirmwareLanguage';

export const DeviceFirmwareScreen = ({
    navigation,
    route: { params },
}: StackToStackCompositeScreenProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes.DeviceFirmware,
    RootStackParamList
>) => {
    const { showAlert } = useAlert();
    const { openModal: openCheckBackupModal, bottomSheetRef, closeModal } = useBottomSheetModal();
    const { navigateToCheckBackup } = useNavigateToCheckBackup();
    const { changeFirmwareLanguage } = useFirmwareLanguage();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isFirmwareUpgradable = useSelector((state: DeviceRootState) =>
        selectIsFirmwareUpgradable(state, selectedDeviceKey),
    );
    const isDeviceBackupRequired = useSelector((state: DeviceRootState) =>
        selectIsDeviceBackupRequired(state, selectedDeviceKey),
    );
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, selectedDeviceKey),
    );
    const isFirmwareUpdateEnabled = useSelector(selectIsFirmwareUpdateFeatureEnabled);

    const withModalClose = (callback: () => void) => () => {
        closeModal();
        callback();
    };

    const handleUpdateConfirmation = useCallback(() => {
        navigation.navigate(DeviceSettingsStackRoutes.FirmwareUpdateStack);
    }, [navigation]);

    const handleConfirmButtonPress = () => {
        if (isDeviceBackupRequired) {
            showAlert({
                title: <Translation id="moduleDeviceSettings.firmware.noBackupAlert.title" />,
                description: (
                    <Translation id="moduleDeviceSettings.firmware.noBackupAlert.description" />
                ),
                primaryButtonTitle: (
                    <Translation id="moduleDeviceSettings.firmware.noBackupAlert.primaryButton" />
                ),
                primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                onPressPrimaryButton: () => {
                    navigation.navigate(RootStackRoutes.DeviceOnboardingStack, {
                        screen: DeviceOnboardingStackRoutes.WalletBackupTutorial,
                    });
                },
                secondaryButtonTitle: (
                    <Translation id="moduleDeviceSettings.firmware.noBackupAlert.secondaryButton" />
                ),
                secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
                onPressSecondaryButton: handleUpdateConfirmation,
            });
        } else {
            openCheckBackupModal();
        }
    };

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleDeviceSettings.firmware.title" />}
                    subtitle={<Translation id="moduleDeviceSettings.firmware.subtitle" />}
                    closeActionType={params.closeActionType}
                />
            }
        >
            <VStack spacing="sp16">
                <FirmwareVersionCard deviceKey={selectedDeviceKey} isUpdateRequired={false}>
                    {isFirmwareUpgradable && (
                        <Button
                            onPress={handleConfirmButtonPress}
                            intent="info"
                            priority="primary"
                            isDisabled={isDiscoveryRunning || !isFirmwareUpdateEnabled}
                            isLoading={isDiscoveryRunning}
                            testID="@device-firmware/update-button"
                        >
                            <Translation id="moduleDeviceSettings.firmware.updateFirmwareButton" />
                        </Button>
                    )}
                </FirmwareVersionCard>
                <FirmwareLanguageCard
                    deviceKey={selectedDeviceKey}
                    onChange={changeFirmwareLanguage}
                />
            </VStack>
            <ConfirmBottomSheet
                ref={bottomSheetRef}
                onConfirm={withModalClose(handleUpdateConfirmation)}
                onCheckBackup={withModalClose(navigateToCheckBackup)}
            />
        </Screen>
    );
};
