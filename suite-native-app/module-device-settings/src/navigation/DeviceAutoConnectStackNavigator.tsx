import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { ContinueOnTrezorScreen } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type DeviceAutoConnectStackParamList,
    DeviceAutoConnectStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { useDeviceAutoConnect } from '../hooks/useDeviceAutoConnect';

const DeviceAutoConnectStack = createNativeStackNavigator<DeviceAutoConnectStackParamList>();

export const DeviceAutoConnectStackNavigator = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(selectedDeviceKey);
    const [isEnableAutoconnectStarted, setIsEnableAutoconnectStarted] = useState(false);

    const { enableAutoConnect } = useDeviceAutoConnect(selectedDeviceKey);

    useFocusEffect(
        useCallback(() => {
            if (!isDeviceConnectionGuardVisible && !isEnableAutoconnectStarted) {
                setIsEnableAutoconnectStarted(true);
                enableAutoConnect();
            }
        }, [isDeviceConnectionGuardVisible, isEnableAutoconnectStarted, enableAutoConnect]),
    );

    return (
        <DeviceAutoConnectStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <DeviceAutoConnectStack.Screen
                    name={DeviceAutoConnectStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <DeviceAutoConnectStack.Screen
                name={DeviceAutoConnectStackRoutes.ConfirmAutoConnect}
                component={ContinueOnTrezorScreen}
            />
        </DeviceAutoConnectStack.Navigator>
    );
};
