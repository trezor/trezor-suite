import { useCallback, useState } from 'react';

import { useFocusEffect } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ContinueOnTrezorScreen, useInitiallySelectedDeviceKey } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type DevicePassphraseStackParamList,
    DevicePassphraseStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { useTogglePassphrase } from '../hooks/useTogglePassphrase';

const BackupAndPassphraseStack = createNativeStackNavigator<DevicePassphraseStackParamList>();

export const DevicePassphraseStackNavigator = () => {
    const deviceKey = useInitiallySelectedDeviceKey();
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(deviceKey);
    const [isTogglePassphraseStarted, setIsTogglePassphraseStarted] = useState(false);

    const { togglePassphrase } = useTogglePassphrase(deviceKey);

    useFocusEffect(
        useCallback(() => {
            if (!isDeviceConnectionGuardVisible && !isTogglePassphraseStarted) {
                setIsTogglePassphraseStarted(true);
                togglePassphrase();
            }
        }, [isDeviceConnectionGuardVisible, isTogglePassphraseStarted, togglePassphrase]),
    );

    return (
        <BackupAndPassphraseStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <BackupAndPassphraseStack.Screen
                    name={DevicePassphraseStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <BackupAndPassphraseStack.Screen
                name={DevicePassphraseStackRoutes.ContinueOnTrezor}
                component={ContinueOnTrezorScreen}
            />
        </BackupAndPassphraseStack.Navigator>
    );
};
