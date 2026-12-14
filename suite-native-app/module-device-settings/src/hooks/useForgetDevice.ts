import { useSelector } from 'react-redux';

import { useNavigation } from '@react-navigation/native';

import {
    type DeviceRootState,
    selectDeviceId,
    selectIsDeviceConnected,
    selectIsDeviceConnectedViaBluetooth,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { forgetDeviceThunk } from '@suite-common/wallet-core';
import {
    type NativeBluetoothRootState,
    selectIsKnownBluetoothDevice,
    useBluetoothDevice,
} from '@suite-native/bluetooth';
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

export const useForgetDevice = (deviceKey: DeviceKey | undefined) => {
    const navigation = useNavigation<NavigationProps>();
    const { dispatch } = useServices(injectDispatch);

    const { showToast } = useToast();
    const { translate } = useTranslate();

    const { unpairBluetoothDevice } = useBluetoothDevice();

    // One device for the flags below and for every forgetDeviceThunk call: the thunk gets its id,
    // so it cannot forget another device that is selected by the time it runs.
    const deviceId = useSelector((state: DeviceRootState) => selectDeviceId(state, deviceKey));
    const isDeviceConnectedViaBluetooth = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnectedViaBluetooth(state, deviceKey),
    );
    const isKnownBluetoothDevice = useSelector(
        (state: NativeBluetoothRootState & DeviceRootState) =>
            selectIsKnownBluetoothDevice(state, deviceKey),
    );
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, deviceKey),
    );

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
