import { useNavigation } from '@react-navigation/native';

import { type DeviceKey } from '@suite-common/suite-types';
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

type DeviceConnectionCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceConnectionCard = ({ deviceKey }: DeviceConnectionCardProps) => {
    const navigation = useNavigation<NavigationProp>();

    const navigateToDeviceConnection = () => {
        navigation.navigate(DeviceSettingsStackRoutes.DeviceConnection);
    };

    return (
        <DeviceSettingsItemCard
            deviceKey={deviceKey}
            icon="plugs"
            title={<Translation id="moduleDeviceSettings.connection.title" />}
            subtitle={<Translation id="moduleDeviceSettings.connection.description" />}
            onPress={navigateToDeviceConnection}
        />
    );
};
