import React from 'react';
import { useSelector } from 'react-redux';

import { useSetAtom } from 'jotai';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectIsDeviceEntropyCheckSupported,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectIsFirmwareUpdateRequiredInApp } from '@suite-native/device';
import { ConfirmFirmwareUpdateScreenFooter, FirmwareVersionCard } from '@suite-native/firmware';
import { Translation } from '@suite-native/intl';
import {
    type DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    type StackProps,
} from '@suite-native/navigation';

import { updateOnboardingAnalyticsAtom } from '../../atoms';
import { DeviceOnboardingScreenWithExitButton } from '../components/DeviceOnboardingScreenWithExitButton';
import { useNavigateToNextScreenAfterFirmwareInstallation } from '../hooks/useNavigateToNextScreenAfterFirmwareInstallation';

/**
 * Whether the user may skip the offered firmware update and continue the onboarding with the current firmware.
 * Intentionally slightly differs from Desktop/Web implementation in packages/suite/src/views/onboarding/steps/FirmwareStep/FirmwareInitialStep.tsx:
 */
const selectCanSkipFirmwareUpdate = (state: DeviceRootState, deviceKey: DeviceKey | undefined) => {
    // Only an optional update ('outdated') can be skipped. 'required' is a distinct firmware status, not a subset
    // of 'outdated', so firmware which Connect marks as required can never be skipped.
    const selectedDevice = selectDeviceByKey(state, deviceKey);
    if (selectedDevice?.firmware !== 'outdated') return false;

    // Partially overlaps with the firmware 'required' above but the Mobile app has its own minimal supported FW versions, on top of those required by Connect.
    // Note: Desktop/Web has no app-scoped requirements like that.
    if (selectIsFirmwareUpdateRequiredInApp(state, selectedDevice.key)) return false;

    // Wallet creation runs the entropy check, so firmware which doesn't support it has to be updated first.
    // Creation would fail otherwise, see `resetDeviceWithEntropyCheckThunk`.
    return selectIsDeviceEntropyCheckSupported(state, selectedDevice.key);
};

export const ConfirmFirmwareUpdateScreen = ({
    navigation,
}: StackProps<
    DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes.ConfirmFirmwareUpdate
>) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const canSkipFirmwareUpdate = useSelector((state: DeviceRootState) =>
        selectCanSkipFirmwareUpdate(state, selectedDeviceKey),
    );

    const updateOnboardingAnalytics = useSetAtom(updateOnboardingAnalyticsAtom);

    const { navigateToNextScreenAfterFirmwareInstallation } =
        useNavigateToNextScreenAfterFirmwareInstallation(selectedDeviceKey);

    const handleUpdateConfirmation = () => {
        navigation.replace(DeviceOnboardingStackRoutes.FirmwareInfo);
    };

    const handleSkipUpdate = () => {
        updateOnboardingAnalytics({
            firmware: 'skip',
        });
        navigateToNextScreenAfterFirmwareInstallation();
    };

    return (
        <DeviceOnboardingScreenWithExitButton
            screenHeaderTitle={<Translation id="firmware.firmwareUpdateScreen.title" />}
            screenHeaderSubtitle={<Translation id="firmware.firmwareUpdateScreen.subtitle" />}
            footer={
                <ConfirmFirmwareUpdateScreenFooter
                    deviceKey={selectedDeviceKey}
                    onUpdateConfirmation={handleUpdateConfirmation}
                    onSkipUpdate={canSkipFirmwareUpdate ? handleSkipUpdate : undefined}
                />
            }
        >
            <FirmwareVersionCard
                deviceKey={selectedDeviceKey}
                isUpdateRequired={!canSkipFirmwareUpdate}
            />
        </DeviceOnboardingScreenWithExitButton>
    );
};
