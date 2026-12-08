import { useNavigation } from '@react-navigation/native';

import { Translation } from '@suite-native/intl';
import {
    type DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';

import { DeviceSettingsItemCard } from './DeviceSettingsItemCard';

type NavigationProp = StackNavigationProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes.DeviceSettings
>;

export const DeviceTutorialCard = () => {
    const navigation = useNavigation<NavigationProp>();

    const handlePress = () => {
        navigation.navigate(DeviceSettingsStackRoutes.DeviceTutorialStack);
    };

    return (
        <DeviceSettingsItemCard
            icon="lightbulb"
            onPress={handlePress}
            title={<Translation id="moduleDeviceSettings.deviceTutorial.title" />}
            subtitle={<Translation id="moduleDeviceSettings.deviceTutorial.subtitle" />}
            testID="@device-tutorial/redirectToDeviceTutorialStack"
        />
    );
};
