import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    selectDeviceId,
    selectIsDeviceConnected,
    selectIsDeviceConnectedViaBluetooth,
    selectSelectedDevice,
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
import { asBluetoothDeviceId } from '@trezor/connect';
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

    const isDeviceConnectedViaBluetooth = useSelector(selectIsDeviceConnectedViaBluetooth);
    const isKnownBluetoothDevice = useSelector(selectIsKnownBluetoothDevice);
    const isDeviceConnected = useSelector(selectIsDeviceConnected);
    const deviceId = useSelector(selectDeviceId) ?? undefined;
    const descriptorId = useSelector(selectSelectedDevice)?.descriptor.id;

    const forgetDeviceAndHandleNavigation = async () => {
        if (isDeviceConnected) {
            dispatch(forgetDeviceThunk({ deviceId, isOsUnpairingFinished: true }));
            navigation.navigate(DeviceSettingsStackRoutes.ForgetDeviceStack, {
                screen: ForgetDeviceStackRoutes.ForgetDeviceFinish,
            });
        } else {
            // Awaited to ensure the home screen is already updated.
            await dispatch(forgetDeviceThunk({ deviceId, isOsUnpairingFinished: true }));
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
                bluetoothId: descriptorId ? asBluetoothDeviceId(descriptorId) : undefined,
                // The device may disconnect and another one be selected before the unpairing resolves.
                onSuccess: () => dispatch(forgetDeviceThunk({ deviceId })),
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
