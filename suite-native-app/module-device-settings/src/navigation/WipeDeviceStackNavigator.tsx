import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { useFocusEffect } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { useWipeDevice } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type WipeDeviceStackParamList,
    WipeDeviceStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { FactoryResetScreen } from '../screens/FactoryResetScreen';
import { WipeDeviceContinueOnTrezorScreen } from '../screens/WipeDeviceContinueOnTrezorScreen';
import { WipeDeviceLoadingScreen } from '../screens/WipeDeviceLoadingScreen';

const WipeDeviceStack = createNativeStackNavigator<WipeDeviceStackParamList>();

export const WipeDeviceStackNavigator = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(selectedDeviceKey);
    const [isWipeDeviceStarted, setIsWipeDeviceStarted] = useState(false);

    const { wipeDevice } = useWipeDevice(selectedDeviceKey);

    useFocusEffect(
        useCallback(() => {
            if (!isDeviceConnectionGuardVisible && !isWipeDeviceStarted) {
                setIsWipeDeviceStarted(true);
                wipeDevice();
            }
        }, [isDeviceConnectionGuardVisible, isWipeDeviceStarted, wipeDevice]),
    );

    return (
        <WipeDeviceStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <WipeDeviceStack.Screen
                    name={WipeDeviceStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <WipeDeviceStack.Screen
                name={WipeDeviceStackRoutes.ContinueOnTrezor}
                component={WipeDeviceContinueOnTrezorScreen}
            />
            <WipeDeviceStack.Screen
                name={WipeDeviceStackRoutes.WipeDeviceLoadingScreen}
                component={WipeDeviceLoadingScreen}
            />
            <WipeDeviceStack.Screen
                name={WipeDeviceStackRoutes.FactoryReset}
                component={FactoryResetScreen}
            />
        </WipeDeviceStack.Navigator>
    );
};
