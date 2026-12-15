import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { selectIsFirmwareUpdateFeatureEnabled } from '../hooks/useIsFirmwareUpdateFeatureEnabled';

type ConfirmFirmwareUpdateScreenFooterProps = {
    deviceKey: DeviceKey | undefined;
    onUpdateConfirmation: () => void;
    onSkipUpdate?: () => void;
};

export const ConfirmFirmwareUpdateScreenFooter = ({
    deviceKey,
    onUpdateConfirmation,
    onSkipUpdate,
}: ConfirmFirmwareUpdateScreenFooterProps) => {
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );
    const isFirmwareUpdateEnabled = useSelector(selectIsFirmwareUpdateFeatureEnabled);

    return (
        <VStack spacing="sp12" marginHorizontal="sp16" marginBottom="sp16">
            <Button
                onPress={onUpdateConfirmation}
                intent={onSkipUpdate ? 'info' : 'critical'}
                priority="primary"
                isDisabled={isDiscoveryRunning || !isFirmwareUpdateEnabled}
                isLoading={isDiscoveryRunning}
                testID="@device-firmware/update-button"
            >
                <Translation id="firmware.firmwareUpdateScreen.updateFirmware" />
            </Button>
            {onSkipUpdate && (
                <Button
                    onPress={onSkipUpdate}
                    testID="@firmware/skip-button"
                    isDisabled={isDiscoveryRunning || !isFirmwareUpdateEnabled}
                    isLoading={isDiscoveryRunning}
                    intent="info"
                    priority="secondary"
                >
                    <Translation id="firmware.firmwareUpdateScreen.skipButton" />
                </Button>
            )}
        </VStack>
    );
};
