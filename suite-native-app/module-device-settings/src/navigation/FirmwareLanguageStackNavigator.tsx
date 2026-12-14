import { useSelector } from 'react-redux';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { ContinueOnTrezorScreen } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type FirmwareLanguageStackParamList,
    FirmwareLanguageStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

const FirmwareLanguageStack = createNativeStackNavigator<FirmwareLanguageStackParamList>();

export const FirmwareLanguageStackNavigator = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(selectedDeviceKey);

    return (
        <FirmwareLanguageStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <FirmwareLanguageStack.Screen
                    name={FirmwareLanguageStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <FirmwareLanguageStack.Screen
                name={FirmwareLanguageStackRoutes.ConfirmLanguageChange}
                component={ContinueOnTrezorScreen}
            />
        </FirmwareLanguageStack.Navigator>
    );
};
