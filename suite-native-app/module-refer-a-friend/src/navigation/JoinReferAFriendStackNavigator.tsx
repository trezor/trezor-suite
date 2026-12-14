import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ContinueOnTrezorScreen, useInitiallySelectedDeviceKey } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type JoinReferAFriendStackParamList,
    JoinReferAFriendStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

const JoinReferAFriendStack = createNativeStackNavigator<JoinReferAFriendStackParamList>();

export const JoinReferAFriendStackNavigator = () => {
    const deviceKey = useInitiallySelectedDeviceKey();
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(deviceKey);

    return (
        <JoinReferAFriendStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <JoinReferAFriendStack.Screen
                    name={JoinReferAFriendStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <JoinReferAFriendStack.Screen
                name={JoinReferAFriendStackRoutes.ContinueOnTrezor}
                component={ContinueOnTrezorScreen}
            />
        </JoinReferAFriendStack.Navigator>
    );
};
