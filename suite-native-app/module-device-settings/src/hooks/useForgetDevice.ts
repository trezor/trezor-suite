import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectIsDeviceConnected,
    selectIsDeviceConnectedViaBluetooth,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { forgetDeviceThunk } from '@suite-common/wallet-core';
import { selectIsKnownBluetoothDevice, useBluetoothDevice } from '@suite-native/bluetooth';
import { useTranslate } from '@suite-native/intl';
import {
    AppTabsRoutes,
    type DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes,
    ForgetDeviceStackRoutes,
    HomeStackRoutes,
    type RootStackParamList,
    RootStackRoutes,
    type StackToStackCompositeNavigationProps,
} from '@suite-native/navigation';
import { useToast } from '@suite-native/toasts';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type NavigationProps = StackToStackCompositeNavigationProps<
    DeviceSettingsStackParamList,
    DeviceSettingsStackRoutes.ForgetDevice,
    RootStackParamList
>;

export const useForgetDevice = () => {
    const navigation = useNavigation<NavigationProps>();
    const { dispatch } = useServices(injectDispatch);

    const { showToast } = useToast();
    const { translate } = useTranslate();

    const { unpairBluetoothDevice } = useBluetoothDevice();

    // TODO(device-key): Use one device for both connection flags below and pass its id to each
    // forgetDeviceThunk call, which otherwise forgets whatever is selected when it runs.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceConnectedViaBluetooth = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnectedViaBluetooth(state, selectedDeviceKey),
    );
    const isKnownBluetoothDevice = useSelector(selectIsKnownBluetoothDevice);
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, selectedDeviceKey),
    );

    const forgetDeviceAndHandleNavigation = async () => {
        if (isDeviceConnected) {
            dispatch(forgetDeviceThunk({ isOsUnpairingFinished: true }));
            navigation.navigate(DeviceSettingsStackRoutes.ForgetDeviceStack, {
                screen: ForgetDeviceStackRoutes.ForgetDeviceFinish,
            });
        } else {
            // Awaited to ensure the home screen is already updated.
            await dispatch(forgetDeviceThunk({ isOsUnpairingFinished: true }));
            navigation.popTo(RootStackRoutes.AppTabs, {
                screen: AppTabsRoutes.HomeStack,
                params: {
                    screen: HomeStackRoutes.Home,
                },
            });
            showToast({
                icon: 'check',
                intent: 'neutral',
                message: translate('moduleDeviceSettings.forgetDevice.successToast'),
            });
        }
    };

    const forgetDevice = () => {
        if (isDeviceConnectedViaBluetooth) {
            navigation.navigate(DeviceSettingsStackRoutes.ForgetDeviceStack, {
                screen: ForgetDeviceStackRoutes.ForgetDeviceConfirmation,
            });
            unpairBluetoothDevice({
                onSuccess: () => dispatch(forgetDeviceThunk()),
                onCancel: navigation.goBack,
            });
        } else if (isKnownBluetoothDevice) {
            navigation.navigate(DeviceSettingsStackRoutes.ForgetDeviceStack, {
                screen: ForgetDeviceStackRoutes.ForgetDeviceGuide,
            });
        } else {
            forgetDeviceAndHandleNavigation();
        }
    };

    return {
        isKnownBluetoothDevice,
        forgetDevice,
        forgetDeviceAndHandleNavigation,
    };
};
