import { useSelector } from 'react-redux';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { ContinueOnTrezorScreen } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type SignVerifyStackParamList,
    SignVerifyStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

const SignVerifyStack = createNativeStackNavigator<SignVerifyStackParamList>();

export const SignVerifyStackNavigator = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(selectedDeviceKey);

    return (
        <SignVerifyStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <SignVerifyStack.Screen
                    name={SignVerifyStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <SignVerifyStack.Screen
                name={SignVerifyStackRoutes.ContinueOnTrezor}
                component={ContinueOnTrezorScreen}
            />
        </SignVerifyStack.Navigator>
    );
};
