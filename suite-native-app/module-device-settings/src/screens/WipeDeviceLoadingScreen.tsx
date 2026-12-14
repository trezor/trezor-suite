import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceInBootloader,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Translation } from '@suite-native/intl';
import {
    AppTabsRoutes,
    type DeviceSettingsStackParamList,
    type DeviceSettingsStackRoutes,
    HomeStackRoutes,
    LoadingSuccessScreen,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';

type NavigationProps = StackToStackCompositeNavigationProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    RootStackParamList
>;

export const WipeDeviceLoadingScreen = () => {
    const navigation = useNavigation<NavigationProps>();
    // The selection on purpose: the wipe replaces the device entry (new device id, new key), so
    // no key kept from before the wipe names the wiped device.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceInBootloader = useSelector((state: DeviceRootState) =>
        selectIsDeviceInBootloader(state, selectedDeviceKey),
    );

    const handleFinish = () => {
        navigation.popTo(RootStackRoutes.AppTabs, {
            screen: AppTabsRoutes.HomeStack,
            params: {
                screen: HomeStackRoutes.Home,
            },
        });
    };

    return (
        <LoadingSuccessScreen
            onFinish={handleFinish}
            title={
                isDeviceInBootloader ? (
                    <Translation id="moduleDeviceSettings.wipeDevice.loadingSuccessScreen.factoryResetTitle" />
                ) : (
                    <Translation id="moduleDeviceSettings.wipeDevice.loadingSuccessScreen.wipedTitle" />
                )
            }
        />
    );
};
