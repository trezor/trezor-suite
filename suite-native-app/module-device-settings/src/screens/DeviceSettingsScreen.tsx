import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceLabel,
    selectDeviceModel,
    selectDeviceName,
    selectIsDeviceInitialized,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { SUPPORTS_DEVICE_AUTHENTICITY_CHECK } from '@suite-common/device-authenticity';
import { TitledSection, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, ScreenHeader, useNavigateToInitialScreen } from '@suite-native/navigation';

import { BackupAndPassphraseCard } from '../components/BackupAndPassphraseCard';
import { DeviceAuthenticityCard } from '../components/DeviceAuthenticityCard';
import { DeviceConnectionCard } from '../components/DeviceConnectionCard';
import { DeviceFirmwareCard } from '../components/DeviceFirmwareCard';
import { DeviceInfo } from '../components/DeviceInfo';
import { DevicePinProtectionCard } from '../components/DevicePinProtectionCard';
import { WipeDeviceCard } from '../components/WipeDeviceCard';
import { useDeviceChangedCheck } from '../hooks/useDeviceChangedCheck';

export const DeviceSettingsScreen = () => {
    const navigateToInitialScreen = useNavigateToInitialScreen();

    // Read once and passed down, so that the screen and its cards show one device.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    useDeviceChangedCheck(selectedDeviceKey);

    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceModel(state, selectedDeviceKey),
    );
    const deviceName = useSelector((state: DeviceRootState) =>
        selectDeviceName(state, selectedDeviceKey),
    );
    const deviceLabel = useSelector((state: DeviceRootState) =>
        selectDeviceLabel(state, selectedDeviceKey),
    );
    const isDeviceInitialized = useSelector((state: DeviceRootState) =>
        selectIsDeviceInitialized(state, selectedDeviceKey),
    );

    if (!deviceModel || !deviceName) {
        return null;
    }

    return (
        <Screen
            header={<ScreenHeader closeActionType="close" closeAction={navigateToInitialScreen} />}
        >
            <VStack spacing="sp40">
                <DeviceInfo
                    deviceKey={selectedDeviceKey}
                    deviceName={deviceLabel || deviceName}
                    deviceModel={deviceModel}
                />
                <TitledSection
                    title={<Translation id="moduleDeviceSettings.sectionTitles.general" />}
                >
                    <DeviceFirmwareCard deviceKey={selectedDeviceKey} />
                    <DeviceConnectionCard deviceKey={selectedDeviceKey} />
                </TitledSection>
                <TitledSection
                    title={<Translation id="moduleDeviceSettings.sectionTitles.security" />}
                >
                    {isDeviceInitialized && (
                        <DevicePinProtectionCard deviceKey={selectedDeviceKey} />
                    )}
                    {isDeviceInitialized && (
                        <BackupAndPassphraseCard deviceKey={selectedDeviceKey} />
                    )}
                    {SUPPORTS_DEVICE_AUTHENTICITY_CHECK[deviceModel] && (
                        <DeviceAuthenticityCard deviceKey={selectedDeviceKey} />
                    )}
                </TitledSection>
                <TitledSection
                    title={<Translation id="moduleDeviceSettings.sectionTitles.dangerZone" />}
                >
                    <WipeDeviceCard deviceKey={selectedDeviceKey} />
                </TitledSection>
            </VStack>
        </Screen>
    );
};
