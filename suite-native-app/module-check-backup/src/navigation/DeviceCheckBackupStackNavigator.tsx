import { useSelector } from 'react-redux';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import {
    type DeviceRootState,
    selectDeviceModel,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type DeviceCheckBackupStackParamList,
    DeviceCheckBackupStackRoutes,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';
import { DeviceModelInternal, models } from '@trezor/device-utils';

import { DeviceCheckBackupFailScreen } from '../screens/DeviceCheckBackupFailScreen';
import { DeviceCheckBackupRecapScreen } from '../screens/DeviceCheckBackupRecapScreen';
import { DeviceCheckBackupScreen } from '../screens/DeviceCheckBackupScreen';
import { DeviceCheckBackupSuccessScreen } from '../screens/DeviceCheckBackupSuccessScreen';
import { DeviceCheckBackupSupportScreen } from '../screens/DeviceCheckBackupSupportScreen';
import { DeviceCheckBackupTutorialScreen } from '../screens/DeviceCheckBackupTutorialScreen';
import { DeviceCheckBackupUnsupportedModelScreen } from '../screens/DeviceCheckBackupUnsupportedModelScreen';

const checkBackupUnsupportedDeviceModels: DeviceModelInternal[] = [DeviceModelInternal.T1B1];

const DeviceCheckBackupStack = createNativeStackNavigator<DeviceCheckBackupStackParamList>();

export const DeviceCheckBackupStackNavigator = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(selectedDeviceKey);

    const deviceModel = useSelector((state: DeviceRootState) =>
        selectDeviceModel(state, selectedDeviceKey),
    );
    const isUnsupportedDeviceModel =
        deviceModel && checkBackupUnsupportedDeviceModels.includes(deviceModel);

    return (
        <DeviceCheckBackupStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isUnsupportedDeviceModel && (
                <DeviceCheckBackupStack.Screen
                    name={DeviceCheckBackupStackRoutes.UnsupportedModel}
                    component={DeviceCheckBackupUnsupportedModelScreen}
                    initialParams={{ deviceModel: models[deviceModel].name }}
                />
            )}
            {isDeviceConnectionGuardVisible && (
                <DeviceCheckBackupStack.Screen
                    name={DeviceCheckBackupStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            <DeviceCheckBackupStack.Screen
                name={DeviceCheckBackupStackRoutes.CheckBackupTutorial}
                component={DeviceCheckBackupTutorialScreen}
            />
            <DeviceCheckBackupStack.Screen
                name={DeviceCheckBackupStackRoutes.CheckBackup}
                component={DeviceCheckBackupScreen}
            />
            <DeviceCheckBackupStack.Screen
                name={DeviceCheckBackupStackRoutes.CheckBackupSuccess}
                component={DeviceCheckBackupSuccessScreen}
            />
            <DeviceCheckBackupStack.Screen
                name={DeviceCheckBackupStackRoutes.CheckBackupRecap}
                component={DeviceCheckBackupRecapScreen}
            />
            <DeviceCheckBackupStack.Screen
                name={DeviceCheckBackupStackRoutes.CheckBackupSupport}
                component={DeviceCheckBackupSupportScreen}
            />
            <DeviceCheckBackupStack.Screen
                name={DeviceCheckBackupStackRoutes.CheckBackupFail}
                component={DeviceCheckBackupFailScreen}
            />
        </DeviceCheckBackupStack.Navigator>
    );
};
