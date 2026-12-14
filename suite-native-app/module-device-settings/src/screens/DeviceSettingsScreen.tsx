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
    useDeviceChangedCheck();

    const navigateToInitialScreen = useNavigateToInitialScreen();

    // TODO(device-key): Pass this key to DeviceInfo and the cards (DeviceFirmwareCard,
    // DevicePinProtectionCard, BackupAndPassphraseCard), which read the selection again on
    // their own and can show another device than this screen.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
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
                <DeviceInfo deviceName={deviceLabel || deviceName} deviceModel={deviceModel} />
                <TitledSection
                    title={<Translation id="moduleDeviceSettings.sectionTitles.general" />}
                >
                    <DeviceFirmwareCard />
                    <DeviceConnectionCard />
                </TitledSection>
                <TitledSection
                    title={<Translation id="moduleDeviceSettings.sectionTitles.security" />}
                >
                    {isDeviceInitialized && <DevicePinProtectionCard />}
                    {isDeviceInitialized && <BackupAndPassphraseCard />}
                    {SUPPORTS_DEVICE_AUTHENTICITY_CHECK[deviceModel] && <DeviceAuthenticityCard />}
                </TitledSection>
                <TitledSection
                    title={<Translation id="moduleDeviceSettings.sectionTitles.dangerZone" />}
                >
                    <WipeDeviceCard />
                </TitledSection>
            </VStack>
        </Screen>
    );
};
