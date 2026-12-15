import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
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

type BackupAndPassphraseCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const BackupAndPassphraseCard = ({ deviceKey }: BackupAndPassphraseCardProps) => {
    const navigation = useNavigation<NavigationProp>();
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    if (!device) {
        return;
    }

    const handleOnPress = () => {
        navigation.navigate(DeviceSettingsStackRoutes.DeviceBackupAndPassphrase);
    };

    return (
        <DeviceSettingsItemCard
            deviceKey={deviceKey}
            icon="wallet"
            title={<Translation id="moduleDeviceSettings.backupAndPassphrase.title" />}
            subtitle={<Translation id="moduleDeviceSettings.backupAndPassphrase.description" />}
            onPress={handleOnPress}
            testID="@device-backupAndPassphrase/redirectToBackupAndPassphraseScreen"
        />
    );
};
