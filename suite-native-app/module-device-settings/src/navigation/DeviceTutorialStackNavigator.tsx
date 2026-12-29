import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ContinueOnTrezorScreen } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type DeviceTutorialStackParamList,
    DeviceTutorialStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

const DeviceTutorialStack = createNativeStackNavigator<DeviceTutorialStackParamList>();

export const DeviceTutorialStackNavigator = () => {
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard();

    return (
        <DeviceTutorialStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <DeviceTutorialStack.Screen
                    name={DeviceTutorialStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <DeviceTutorialStack.Screen
                name={DeviceTutorialStackRoutes.ContinueOnTrezor}
                component={ContinueOnTrezorScreen}
            />
        </DeviceTutorialStack.Navigator>
    );
};
