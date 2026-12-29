import { Translation } from '@suite-native/intl';

import { DeviceSettingsItemCard } from './DeviceSettingsItemCard';
import { useDeviceTutorial } from '../hooks/useDeviceTutorial';

export const DeviceTutorialCard = () => {
    const { startDeviceTutorial } = useDeviceTutorial();

    return (
        <DeviceSettingsItemCard
            icon="lightbulb"
            onPress={startDeviceTutorial}
            title={<Translation id="moduleDeviceSettings.deviceTutorial.title" />}
            subtitle={<Translation id="moduleDeviceSettings.deviceTutorial.subtitle" />}
            testID="@device-tutorial/redirectToDeviceTutorialStack"
        />
    );
};
