import { useSelector } from 'react-redux';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { type DeviceRootState } from '@suite-common/device';
import { type AccountsRootState, selectDeviceKeyByAccountKey } from '@suite-common/wallet-core';
import {
    DeviceConnectionGuardScreen,
    useDeviceConnectionGuard,
} from '@suite-native/device-authorization';
import {
    type ReceiveAddressVerificationStackParamList,
    ReceiveAddressVerificationStackRoutes,
    type ReceiveStackParamList,
    type ReceiveStackRoutes,
    type StackProps,
    stackNavigationOptionsConfig,
} from '@suite-native/navigation';

import { ReceiveAddressVerificationScreen } from '../screens/ReceiveAddressVerificationScreen';

const ReceiveAddressVerificationStack =
    createNativeStackNavigator<ReceiveAddressVerificationStackParamList>();

export const ReceiveAddressVerificationStackNavigator = ({
    route: {
        params: { accountKey, addressPath, source },
    },
}: StackProps<ReceiveStackParamList, ReceiveStackRoutes.ReceiveAddressVerification>) => {
    // The device of the account verifies its address, so the guard waits for that device.
    const accountDeviceKey = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectDeviceKeyByAccountKey(state, accountKey),
    );
    const { isDeviceConnectionGuardVisible } = useDeviceConnectionGuard(accountDeviceKey);

    if (isDeviceConnectionGuardVisible) {
        return (
            <ReceiveAddressVerificationStack.Navigator screenOptions={stackNavigationOptionsConfig}>
                <ReceiveAddressVerificationStack.Screen
                    name={ReceiveAddressVerificationStackRoutes.DeviceConnectionGuard}
                    component={DeviceConnectionGuardScreen}
                />
            </ReceiveAddressVerificationStack.Navigator>
        );
    }

    return (
        <ReceiveAddressVerificationStack.Navigator screenOptions={stackNavigationOptionsConfig}>
            <ReceiveAddressVerificationStack.Screen
                name={ReceiveAddressVerificationStackRoutes.ContinueOnTrezor}
                component={ReceiveAddressVerificationScreen}
                initialParams={{ accountKey, addressPath, source }}
            />
        </ReceiveAddressVerificationStack.Navigator>
    );
};
