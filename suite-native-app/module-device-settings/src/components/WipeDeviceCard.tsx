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

type WipeDeviceCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const WipeDeviceCard = ({ deviceKey }: WipeDeviceCardProps) => {
    const navigation = useNavigation<NavigationProp>();

    const handleRedirect = () => {
        navigation.navigate(DeviceSettingsStackRoutes.WipeDevice);
    };

    return (
        <DeviceSettingsItemCard
            deviceKey={deviceKey}
            title={<Translation id="moduleDeviceSettings.wipeDevice.title" />}
            icon="warningOctagon"
            subtitle={<Translation id="moduleDeviceSettings.wipeDevice.subtitle" />}
            onPress={handleRedirect}
            variant="danger"
            testID="@wipeDevice/redirectToWipeDeviceScreen"
        />
    );
};
