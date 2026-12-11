import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceConnected,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { AnimatedBannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    DeviceSettingsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';

import { selectShouldDisplaySuiteSyncFirmwareUpdateAlert } from '../homescreenSelectors';

export const SuiteSyncFirmwareUpdateAlert = () => {
    const shouldDisplaySuiteSyncFirmwareUpdateAlert = useSelector(
        selectShouldDisplaySuiteSyncFirmwareUpdateAlert,
    );
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, selectedDeviceKey),
    );
    const navigation =
        useNavigation<StackNavigationProps<RootStackParamList, RootStackRoutes.AppTabs>>();

    if (!shouldDisplaySuiteSyncFirmwareUpdateAlert || !isDeviceConnected) {
        return null;
    }

    const handleUpdateFirmware = () => {
        navigation.navigate(RootStackRoutes.DeviceSettingsStack, {
            screen: DeviceSettingsStackRoutes.DeviceFirmware,
            params: { closeActionType: 'close' },
        });
    };

    return (
        <AnimatedBannerFull
            intent="info"
            title={<Translation id="moduleHome.suiteSyncFirmwareUpdateAlert.title" />}
            description={<Translation id="moduleHome.suiteSyncFirmwareUpdateAlert.description" />}
            primaryButtonLabel={<Translation id="moduleHome.suiteSyncFirmwareUpdateAlert.button" />}
            onPressPrimaryButton={handleUpdateFirmware}
        />
    );
};
