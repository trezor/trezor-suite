import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { Button } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    DeviceSettingsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { useDeviceManager } from '../hooks/useDeviceManager';

type NavigationProp = StackToStackCompositeNavigationProps<
    RootStackParamList,
    RootStackRoutes.AppTabs,
    RootStackParamList
>;

type DeviceSettingsButtonProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceSettingsButton = ({ deviceKey }: DeviceSettingsButtonProps) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const navigation = useNavigation<NavigationProp>();
    const { setIsDeviceManagerVisible } = useDeviceManager();
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, deviceKey),
    );

    const handleDeviceRedirect = () => {
        setIsDeviceManagerVisible(false);
        navigation.navigate(RootStackRoutes.DeviceSettingsStack, {
            screen: DeviceSettingsStackRoutes.DeviceSettings,
        });
        analytics.report({
            type: events.switcherEvent.name,
            payload: { action: 'deviceSettings' },
        });
    };

    if (!selectedDevice) return null;

    return (
        <Button
            intent="neutral"
            priority="secondary"
            iconLeft="gear"
            onPress={handleDeviceRedirect}
            testID="@device-manager/device-settings-button"
        >
            <Translation id="deviceManager.deviceButtons.deviceSettings" />
        </Button>
    );
};
