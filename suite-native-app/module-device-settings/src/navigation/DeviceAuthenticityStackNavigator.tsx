import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { ContinueOnTrezorScreen, useDeviceAuthenticityCheck } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type DeviceAuthenticityStackParamList,
    DeviceAuthenticityStackRoutes,
    type DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { DeviceAuthenticitySuccessScreen } from '../screens/DeviceAuthenticitySuccessScreen';

const DeviceAuthenticityStack = createNativeStackNavigator<DeviceAuthenticityStackParamList>();

type NavigationProp = StackToStackCompositeNavigationProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes.DeviceAuthenticityStack,
    RootStackParamList
>;

export const DeviceAuthenticityStackNavigator = () => {
    const navigation = useNavigation<NavigationProp>();

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(selectedDeviceKey);
    const { checkDeviceAuthenticity } = useDeviceAuthenticityCheck(selectedDeviceKey);
    const [isAuthenticityCheckStarted, setIsAuthenticityCheckStarted] = useState(false);

    const handleSuccess = useCallback(() => {
        navigation.navigate(DeviceSettingsStackRoutes.DeviceAuthenticityStack, {
            screen: DeviceAuthenticityStackRoutes.AuthenticitySuccess,
        });
    }, [navigation]);

    const handleFailure = useCallback(() => {
        navigation.navigate(RootStackRoutes.DeviceCompromisedModal, {
            failedCheck: 'device-authenticity',
        });
    }, [navigation]);

    useEffect(() => {
        if (!isDeviceConnectionGuardVisible && !isAuthenticityCheckStarted) {
            setIsAuthenticityCheckStarted(true);
            checkDeviceAuthenticity({ handleSuccess, handleFailure });
        }
    }, [
        isDeviceConnectionGuardVisible,
        isAuthenticityCheckStarted,
        checkDeviceAuthenticity,
        handleSuccess,
        handleFailure,
    ]);

    return (
        <DeviceAuthenticityStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <DeviceAuthenticityStack.Screen
                    name={DeviceAuthenticityStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <DeviceAuthenticityStack.Screen
                name={DeviceAuthenticityStackRoutes.AuthenticityCheck}
                component={ContinueOnTrezorScreen}
            />
            <DeviceAuthenticityStack.Screen
                name={DeviceAuthenticityStackRoutes.AuthenticitySuccess}
                component={DeviceAuthenticitySuccessScreen}
            />
        </DeviceAuthenticityStack.Navigator>
    );
};
