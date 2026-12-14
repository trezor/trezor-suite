import { useSelector } from 'react-redux';

import { A } from '@mobily/ts-belt';
import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import {
    type DeviceRootState,
    selectDeviceButtonRequestsCodes,
    selectDevicePath,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { ContinueOnTrezorScreen } from '@suite-native/device';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
    usePinAction,
} from '@suite-native/device-authorization';
import {
    type DevicePinProtectionStackParamList,
    DevicePinProtectionStackRoutes,
    type DeviceSettingsStackParamList,
    type DeviceSettingsStackRoutes,
    type StackNavigationProps,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import {
    ConfirmNewPinScreen,
    EnterCurrentPinScreen,
    EnterNewPinScreen,
} from '../screens/EnterPinScreen';

const DevicePinProtectionStack = createNativeStackNavigator<DevicePinProtectionStackParamList>();

type NavigationProp = StackNavigationProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes.DevicePinProtectionStack
>;

export const DevicePinProtectionStackNavigator = () => {
    const navigation = useNavigation<NavigationProp>();

    const route =
        useRoute<
            RouteProp<
                DeviceSettingsStackParamList,
                DeviceSettingsStackRoutes.DevicePinProtectionStack
            >
        >();

    const { type } = route.params;
    usePinAction({ type, onSuccess: navigation.goBack });

    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard();

    // TODO(device-key): Read the button requests of the device usePinAction runs changePin on,
    // not of the device selected at read time, which can change during the PIN flow.
    const buttonRequestCodes = useSelector((state: DeviceRootState) =>
        selectDeviceButtonRequestsCodes(
            state,
            selectDevicePath(state, selectSelectedDeviceKey(state)),
        ),
    );
    const lastButtonRequestCode = A.last(buttonRequestCodes);

    const isEnterCurrentPin = lastButtonRequestCode === 'PinMatrixRequestType_Current';
    const isEnterNewPin = lastButtonRequestCode === 'PinMatrixRequestType_NewFirst';
    const isConfirmNewPin = lastButtonRequestCode === 'PinMatrixRequestType_NewSecond';
    const isContinueOnTrezor = !isEnterCurrentPin && !isEnterNewPin && !isConfirmNewPin;

    // To indicate progress to the user we need separate screens for individual steps of the flow.
    // At the same time we need just one available so that navigation.goBack() works as expected.
    return (
        <DevicePinProtectionStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            {isDeviceConnectionGuardVisible && (
                <DevicePinProtectionStack.Screen
                    name={DevicePinProtectionStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            )}
            {isContinueOnTrezor && (
                <DevicePinProtectionStack.Screen
                    name={DevicePinProtectionStackRoutes.ContinueOnTrezor}
                    component={ContinueOnTrezorScreen}
                />
            )}
            {isEnterCurrentPin && (
                <DevicePinProtectionStack.Screen
                    name={DevicePinProtectionStackRoutes.EnterCurrentPin}
                    component={EnterCurrentPinScreen}
                />
            )}
            {isEnterNewPin && (
                <DevicePinProtectionStack.Screen
                    name={DevicePinProtectionStackRoutes.EnterNewPin}
                    component={EnterNewPinScreen}
                />
            )}
            {isConfirmNewPin && (
                <DevicePinProtectionStack.Screen
                    name={DevicePinProtectionStackRoutes.ConfirmNewPin}
                    component={ConfirmNewPinScreen}
                />
            )}
        </DevicePinProtectionStack.Navigator>
    );
};
