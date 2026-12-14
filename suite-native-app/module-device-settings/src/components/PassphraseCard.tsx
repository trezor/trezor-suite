import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectIsDeviceProtectedByPassphrase } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { TouchableSwitchRow } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    type DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';

type NavigationProp = StackNavigationProps<DeviceSettingsStackParamList, DeviceSettingsStackRoutes>;

type PassphraseCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const PassphraseCard = ({ deviceKey }: PassphraseCardProps) => {
    const navigation = useNavigation<NavigationProp>();

    const isPassphraseEnabled = useSelector((state: DeviceRootState) =>
        selectIsDeviceProtectedByPassphrase(state, deviceKey),
    );

    const navigateToDevicePassphraseStack = () => {
        navigation.navigate(DeviceSettingsStackRoutes.DevicePassphraseStack);
    };

    return (
        <TouchableSwitchRow
            isChecked={isPassphraseEnabled}
            onChange={navigateToDevicePassphraseStack}
            icon="password"
            accessibilityLabel="passphrase"
            text={<Translation id="moduleDeviceSettings.passphrase.title" />}
            description={<Translation id="moduleDeviceSettings.passphrase.description" />}
            testID="@device-passphrase/passphrase"
        />
    );
};
