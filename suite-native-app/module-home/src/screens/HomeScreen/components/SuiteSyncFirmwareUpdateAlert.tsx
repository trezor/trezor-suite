import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectIsDeviceConnected } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { AnimatedBannerFull } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    DeviceSettingsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackNavigationProps,
} from '@suite-native/navigation';

import {
    type HomeScreenRootState,
    selectShouldDisplaySuiteSyncFirmwareUpdateAlert,
} from '../homescreenSelectors';

type SuiteSyncFirmwareUpdateAlertProps = {
    // The wallet the alert is about, named by the caller that decided to show the alert.
    deviceKey: DeviceKey | undefined;
};

export const SuiteSyncFirmwareUpdateAlert = ({ deviceKey }: SuiteSyncFirmwareUpdateAlertProps) => {
    const shouldDisplaySuiteSyncFirmwareUpdateAlert = useSelector((state: HomeScreenRootState) =>
        selectShouldDisplaySuiteSyncFirmwareUpdateAlert(state, deviceKey),
    );
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, deviceKey),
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
