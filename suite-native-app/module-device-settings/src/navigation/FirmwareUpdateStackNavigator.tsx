import { useSelector } from 'react-redux';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type FirmwareUpdateStackParamList,
    FirmwareUpdateStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { ConfirmFirmwareUpdateScreen } from '../screens/ConfirmFirmwareUpdateScreen';
import { FirmwareInstallationScreen } from '../screens/FirmwareInstallationScreen';
import { ThpConfirmationScreen } from '../screens/ThpConfirmationScreen';

const FirmwareUpdateStack = createNativeStackNavigator<FirmwareUpdateStackParamList>();

export const FirmwareUpdateStackNavigator = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(selectedDeviceKey);

    return (
        <FirmwareUpdateStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <FirmwareUpdateStack.Screen
                    name={FirmwareUpdateStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <FirmwareUpdateStack.Screen
                name={FirmwareUpdateStackRoutes.ConfirmFirmwareUpdate}
                component={ConfirmFirmwareUpdateScreen}
            />
            <FirmwareUpdateStack.Screen
                name={FirmwareUpdateStackRoutes.FirmwareInstallation}
                component={FirmwareInstallationScreen}
            />
            <FirmwareUpdateStack.Screen
                name={FirmwareUpdateStackRoutes.ThpConfirmation}
                component={ThpConfirmationScreen}
            />
        </FirmwareUpdateStack.Navigator>
    );
};
