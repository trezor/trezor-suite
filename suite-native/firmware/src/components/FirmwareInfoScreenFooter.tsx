import { useSelector } from 'react-redux';

import { type DeviceRootState, selectHasDeviceFirmwareInstalled } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { selectIsFirmwareUpdateFeatureEnabled } from '../hooks/useIsFirmwareUpdateFeatureEnabled';

type FirmwareInfoScreenFooterProps = {
    deviceKey: DeviceKey | undefined;
    onUpdateConfirmation: () => void;
    onCancel: () => void;
};

export const FirmwareInfoScreenFooter = ({
    deviceKey,
    onUpdateConfirmation,
    onCancel,
}: FirmwareInfoScreenFooterProps) => {
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const hasDeviceFirmwareInstalled = useSelector((state: DeviceRootState) =>
        selectHasDeviceFirmwareInstalled(state, deviceKey),
    );
    const isFirmwareUpdateEnabled = useSelector(selectIsFirmwareUpdateFeatureEnabled);

    const confirmButtonTranslationId = hasDeviceFirmwareInstalled
        ? 'firmware.firmwareInfoScreen.updateButton'
        : 'firmware.firmwareInfoScreen.installButton';

    return (
        <VStack spacing="sp12" marginHorizontal="sp16" marginBottom="sp16">
            <Button
                onPress={onUpdateConfirmation}
                isDisabled={isDiscoveryRunning || !isFirmwareUpdateEnabled}
                isLoading={isDiscoveryRunning}
                testID="@firmware-info-footer/update-button"
            >
                <Translation id={confirmButtonTranslationId} />
            </Button>
            <Button
                onPress={onCancel}
                testID="@firmware-info-footer/cancel-button"
                isDisabled={isDiscoveryRunning || !isFirmwareUpdateEnabled}
                isLoading={isDiscoveryRunning}
                intent="neutral"
                priority="secondary"
            >
                <Translation id="firmware.firmwareInfoScreen.cancelButton" />
            </Button>
        </VStack>
    );
};
